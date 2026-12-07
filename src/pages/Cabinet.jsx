import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getIngredients } from '../api'
import { getIngredientVisual } from '../drinkColors'

const STORAGE_KEY = 'cocktail-cabinet'

const KIND_ORDER = [
    { key: 'base', label: 'Base Spirits' },
    { key: 'liqueur', label: 'Liqueurs & Aperitifs' },
    { key: 'juice', label: 'Fresh Juices' },
    { key: 'syrup', label: 'Syrups & Sweeteners' },
    { key: 'bitter', label: 'Bitters' },
    { key: 'other', label: 'Mixers & Sodas' },
    { key: 'garnish', label: 'Garnishes' },
]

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
    const [saved, setSaved] = useState(readCabinet)
    const [search, setSearch] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getIngredients()
            .then((data) => {
                setIngredients(data)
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

    const q = search.trim().toLowerCase()
    const filtered = ingredients.filter((ing) => !q || ing.name.toLowerCase().includes(q))

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                <div>
                    <h1 className="h2 mb-1">My Cabinet</h1>
                    <p className="text-muted small mb-0">
                        Tick the bottles and mixers you keep at home. Saved in your browser automatically.
                    </p>
                </div>
                <div className="d-flex align-items-center gap-2">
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
                    <Link className="btn btn-dark btn-sm px-3" to="/suggestions">
                        Find cocktails
                    </Link>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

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
                                        <div
                                            key={ingredient.id}
                                            className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill"
                                            style={{
                                                border: checked
                                                    ? '1px solid var(--accent)'
                                                    : '1px solid var(--border)',
                                                background: checked
                                                    ? 'color-mix(in srgb, var(--accent) 18%, var(--surface))'
                                                    : 'rgba(12, 11, 14, 0.55)',
                                                transition: 'border-color 0.16s ease, background-color 0.16s ease',
                                            }}
                                        >
                                            <input
                                                className="form-check-input m-0"
                                                type="checkbox"
                                                id={`cabinet-${ingredient.id}`}
                                                checked={checked}
                                                onChange={() => toggle(ingredient.name)}
                                            />
                                            <span
                                                className="drink-dot"
                                                style={{ background: hex, width: '7px', height: '7px' }}
                                            />
                                            <label
                                                className="form-check-label small"
                                                htmlFor={`cabinet-${ingredient.id}`}
                                                style={{ cursor: 'pointer', color: checked ? 'var(--text)' : 'var(--text-muted)' }}
                                            >
                                                {ingredient.name}
                                            </label>
                                        </div>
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