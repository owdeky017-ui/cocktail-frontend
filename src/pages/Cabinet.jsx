import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCocktails, getIngredients } from '../api'
import { getIngredientVisual, setAmbientDrinkColor } from '../drinkColors'

const STORAGE_KEY = 'cocktail-cabinet'

const KIND_ORDER = [
    { key: 'base', label: 'Base Spirits' },
    { key: 'liqueur', label: 'Liqueurs & Aperitifs' },
    { key: 'sparkling', label: 'Wine & Sparkling' },
    { key: 'juice', label: 'Fresh Juices' },
    { key: 'syrup', label: 'Syrups & Sweeteners' },
    { key: 'bitter', label: 'Bitters' },
    { key: 'seasoning', label: 'Seasoning' },
    { key: 'mixer', label: 'Mixers & Sodas' },
    { key: 'dairy', label: 'Dairy & Cream' },
    { key: 'garnish', label: 'Garnishes' },
    { key: 'other', label: 'Other' },
]

const EQUIVALENT_GROUPS = [
    ['kahlua', 'coffee liqueur'],
    ['cointreau', 'triple sec'],
    ['light rum', 'white rum', 'silver rum'],
    ['prosecco', 'champagne'],
    ['ginger beer', 'ginger ale'],
    ['bourbon', 'blended whiskey', 'whiskey'],
]

function hasIngredientOrEquivalent(targetName, savedSet) {
    const key = targetName.trim().toLowerCase()
    if (savedSet.has(key)) return true
    for (const group of EQUIVALENT_GROUPS) {
        if (group.includes(key) && group.some((alias) => savedSet.has(alias))) {
            return true
        }
    }
    return false
}

function rgbToHex([r, g, b]) {
    return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function readCabinet() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY)
        const parsed = stored ? JSON.parse(stored) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

function Cabinet() {
    const [ingredients, setIngredients] = useState([])
    const [cocktails, setCocktails] = useState([])
    const [saved, setSaved] = useState(readCabinet)
    const [search, setSearch] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        setAmbientDrinkColor('#C9A24B')
        Promise.all([getIngredients(), getCocktails()])
            .then(([ingredientData, cocktailData]) => {
                setIngredients(ingredientData)
                setCocktails(cocktailData)
                setError('')
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [])

    function toggle(name) {
        const next = saved.includes(name)
            ? saved.filter((item) => item !== name)
            : [...saved, name]
        setSaved(next)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }

    function clearAll() {
        setSaved([])
        localStorage.removeItem(STORAGE_KEY)
    }

    if (loading) {
        return <p className="text-muted">Loading...</p>
    }

    const savedSet = new Set(saved.map((item) => item.trim().toLowerCase()))
    const readyCocktails = []
    const almostCocktails = []

    for (const cocktail of cocktails) {
        if (!cocktail.items || cocktail.items.length === 0) continue
        const missing = cocktail.items
            .map((row) => row.ingredient.name)
            .filter((name) => !hasIngredientOrEquivalent(name, savedSet))
        if (missing.length === 0) {
            readyCocktails.push(cocktail)
        } else if (missing.length === 1) {
            almostCocktails.push({
                id: cocktail.id,
                name: cocktail.name,
                missingName: missing[0],
            })
        }
    }

    const q = search.trim().toLowerCase()
    const filtered = ingredients.filter((ing) => !q || ing.name.toLowerCase().includes(q))

    const ctaLabel =
        almostCocktails.length > 0 && readyCocktails.length === 0
            ? `Find cocktails (0 ready · ${almostCocktails.length} almost)`
            : `Find cocktails (${readyCocktails.length} ready)`

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                <div>
                    <h1 className="h2 mb-1">My Cabinet</h1>
                    <p className="text-muted small mb-0">
                        Click bottles to mark what you have. Recognises common swaps (e.g. Cointreau ↔ Triple sec, Kahlua ↔ Coffee liqueur).
                    </p>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="swatch-pill">
                        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{saved.length}</span>
                        <span>in cabinet</span>
                    </span>
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        disabled={saved.length === 0}
                        onClick={clearAll}
                    >
                        Clear all
                    </button>
                    {saved.length === 0 ? (
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm px-3"
                            disabled
                            style={{ opacity: 0.7, cursor: 'not-allowed' }}
                        >
                            Find cocktails (0 ready)
                        </button>
                    ) : (
                        <Link className="btn btn-dark btn-sm px-3" to="/suggestions">
                            {ctaLabel}
                        </Link>
                    )}
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {saved.length > 0 && almostCocktails.length > 0 && (
                <div
                    className="surface-panel p-3 mb-3"
                    style={{ borderColor: 'color-mix(in srgb, var(--accent) 45%, var(--border))' }}
                >
                    <div
                        className="small text-uppercase mb-2"
                        style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}
                    >
                        Almost there · 1 ingredient away ({almostCocktails.length})
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                        {almostCocktails.slice(0, 8).map((item) => (
                            <div
                                key={item.id}
                                className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill"
                                style={{
                                    background: 'rgba(12, 11, 14, 0.7)',
                                    border: '1px solid var(--border)',
                                    fontSize: '0.8rem',
                                }}
                            >
                                <Link
                                    to={`/cocktails/${item.id}`}
                                    className="text-decoration-none"
                                    style={{ color: 'var(--text)', fontWeight: 600 }}
                                    title={`View ${item.name} recipe`}
                                >
                                    {item.name}
                                </Link>
                                <span style={{ color: 'var(--text-muted)' }}>·</span>
                                <button
                                    type="button"
                                    className="btn btn-link p-0 text-decoration-none"
                                    style={{ color: 'var(--accent)', fontSize: '0.78rem', fontWeight: 500 }}
                                    title={`Add ${item.missingName} to your cabinet`}
                                    onClick={() => toggle(item.missingName)}
                                >
                                    + Add {item.missingName}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <input
                className="form-control mb-4"
                placeholder="Search ingredients in your bar..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
            />

            <div className="d-flex flex-column gap-3">
                {KIND_ORDER.map((group) => {
                    const groupItems = filtered.filter((ing) => (ing.kind || 'other') === group.key)
                    if (groupItems.length === 0) return null
                    return (
                        <div className="surface-panel p-3" key={group.key}>
                            <div
                                className="small text-uppercase mb-2"
                                style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}
                            >
                                {group.label} ({groupItems.length})
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                {groupItems.map((ingredient) => {
                                    const checked = saved.includes(ingredient.name)
                                    const hex = rgbToHex(getIngredientVisual(ingredient.name, ingredient.kind).rgb)
                                    return (
                                        <button
                                            key={ingredient.id}
                                            type="button"
                                            role="checkbox"
                                            aria-checked={checked}
                                            aria-label={ingredient.name}
                                            onClick={() => toggle(ingredient.name)}
                                            className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill"
                                            style={{
                                                border: checked
                                                    ? '1px solid var(--accent)'
                                                    : '1px solid var(--border)',
                                                background: checked
                                                    ? 'var(--accent)'
                                                    : 'rgba(12, 11, 14, 0.58)',
                                                color: checked ? '#0C0B0E' : 'var(--text)',
                                                fontWeight: checked ? 600 : 400,
                                                fontSize: '0.84rem',
                                                cursor: 'pointer',
                                                transition: 'background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease',
                                            }}
                                        >
                                            <span
                                                className="drink-dot"
                                                style={{
                                                    background: hex,
                                                    width: '8px',
                                                    height: '8px',
                                                    boxShadow: checked
                                                        ? '0 0 0 1.5px rgba(12, 11, 14, 0.45)'
                                                        : '0 0 0 1px rgba(255, 255, 255, 0.2)',
                                                }}
                                            />
                                            <span>{ingredient.name}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </div>
        </>
    )
}

export default Cabinet