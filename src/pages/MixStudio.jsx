import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getIngredients } from '../api'
import CocktailGlass from '../components/CocktailGlass'
import { getIngredientVisual } from '../drinkColors'

const GLASS_OPTIONS = [
    { key: 'Rocks', label: 'Rocks' },
    { key: 'Coupe', label: 'Coupe' },
    { key: 'Highball', label: 'Highball' },
    { key: 'Martini', label: 'Martini' },
]

const KIND_TABS = [
    { key: '', label: 'All' },
    { key: 'base', label: 'Base Spirits' },
    { key: 'liqueur', label: 'Liqueurs' },
    { key: 'juice', label: 'Juices' },
    { key: 'syrup', label: 'Syrups' },
    { key: 'bitter', label: 'Bitters' },
    { key: 'other', label: 'Mixers' },
    { key: 'garnish', label: 'Garnish' },
]

const PRESETS = [
    {
        label: 'Negroni',
        glass: 'Rocks',
        category: 'Classic',
        recipe: [
            { name: 'Gin', quantity: 30, unit: 'ml' },
            { name: 'Campari', quantity: 30, unit: 'ml' },
            { name: 'Sweet Vermouth', quantity: 30, unit: 'ml' },
        ],
    },
    {
        label: 'Gin Sour',
        glass: 'Coupe',
        category: 'Sour',
        recipe: [
            { name: 'Gin', quantity: 50, unit: 'ml' },
            { name: 'Lemon juice', quantity: 25, unit: 'ml' },
            { name: 'Syrup', quantity: 15, unit: 'ml' },
        ],
    },
    {
        label: 'Gin Tonic',
        glass: 'Highball',
        category: 'Refreshing',
        recipe: [
            { name: 'Gin', quantity: 50, unit: 'ml' },
            { name: 'Tonic Water', quantity: 150, unit: 'ml' },
        ],
    },
]

function defaultStep(kind) {
    if (kind === 'base' || kind === 'liqueur') return { quantity: 30, unit: 'ml' }
    if (kind === 'juice') return { quantity: 25, unit: 'ml' }
    if (kind === 'syrup') return { quantity: 15, unit: 'ml' }
    if (kind === 'bitter') return { quantity: 2, unit: 'dash' }
    if (kind === 'garnish') return { quantity: 1, unit: 'piece' }
    return { quantity: 50, unit: 'ml' }
}

function rgbToHex([r, g, b]) {
    return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function MixStudio() {
    const navigate = useNavigate()
    const [ingredients, setIngredients] = useState([])
    const [glass, setGlass] = useState('Rocks')
    const [kindFilter, setKindFilter] = useState('')
    const [search, setSearch] = useState('')
    const [poured, setPoured] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const presetTimersRef = useRef([])

    useEffect(() => {
        getIngredients()
            .then((data) => {
                setIngredients(data)
                setError('')
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [])

    function pourIngredient(ingredient) {
        const step = defaultStep(ingredient.kind)
        setPoured((prev) => {
            const existing = prev.find((row) => row.ingredient_id === ingredient.id)
            if (existing) {
                return prev.map((row) =>
                    row.ingredient_id === ingredient.id
                        ? { ...row, quantity: Math.round((row.quantity + step.quantity) * 100) / 100 }
                        : row
                )
            }
            return [
                ...prev,
                {
                    ingredient_id: ingredient.id,
                    name: ingredient.name,
                    kind: ingredient.kind,
                    quantity: step.quantity,
                    unit: step.unit,
                },
            ]
        })
    }

    function removePoured(ingredientId) {
        setPoured((prev) => prev.filter((row) => row.ingredient_id !== ingredientId))
    }

    function clearPresetTimers() {
        presetTimersRef.current.forEach((t) => clearTimeout(t))
        presetTimersRef.current = []
    }

    function applyPreset(preset) {
        clearPresetTimers()
        setGlass(preset.glass)
        setPoured([])

        const matchedSteps = preset.recipe
            .map((step) => {
                const match = ingredients.find(
                    (ing) => ing.name.trim().toLowerCase() === step.name.trim().toLowerCase()
                )
                if (!match) return null
                return {
                    ingredient_id: match.id,
                    name: match.name,
                    kind: match.kind,
                    quantity: step.quantity,
                    unit: step.unit,
                }
            })
            .filter(Boolean)

        matchedSteps.forEach((row, index) => {
            const timer = setTimeout(() => {
                setPoured((prev) => [...prev, row])
            }, index * 760 + 120)
            presetTimersRef.current.push(timer)
        })
    }

    function handleSaveAsCocktail() {
        if (poured.length === 0) return
        navigate('/cocktails/new', {
            state: {
                draft: {
                    glass,
                    category: 'Signature',
                    items: poured.map((row) => ({
                        ingredient_id: String(row.ingredient_id),
                        quantity: String(row.quantity),
                        unit: row.unit,
                    })),
                },
            },
        })
    }

    if (loading) {
        return <p className="text-muted">Loading...</p>
    }

    const filteredIngredients = ingredients.filter((ing) => {
        const matchKind = !kindFilter || ing.kind === kindFilter
        const matchText = !search.trim() || ing.name.toLowerCase().includes(search.trim().toLowerCase())
        return matchKind && matchText
    })

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                <div>
                    <h1 className="h2 mb-1">Mix Studio</h1>
                    <p className="text-muted small mb-0">
                        Choose a glass and click ingredients to pour live, blend colors, and save your own recipe.
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        disabled={poured.length === 0}
                        onClick={() => setPoured([])}
                    >
                        Clear glass
                    </button>
                    <button
                        type="button"
                        className="btn btn-dark btn-sm px-3"
                        disabled={poured.length === 0}
                        onClick={handleSaveAsCocktail}
                    >
                        Save as Cocktail
                    </button>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="row g-4 align-items-start">
                <div className="col-lg-7">
                    <div className="surface-panel p-4">
                        <div className="small text-uppercase mb-2" style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}>
                            1. Glassware
                        </div>
                        <div className="row g-2 mb-4">
                            {GLASS_OPTIONS.map((opt) => (
                                <div className="col-6 col-sm-3" key={opt.key}>
                                    <button
                                        type="button"
                                        className={`btn btn-sm w-100 ${glass === opt.key ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        onClick={() => setGlass(opt.key)}
                                    >
                                        {opt.label}
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="small text-uppercase mb-2" style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}>
                            2. Quick Classic Presets
                        </div>
                        <div className="d-flex flex-wrap gap-2 mb-4">
                            {PRESETS.map((preset) => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    className="btn btn-outline-dark btn-sm"
                                    onClick={() => applyPreset(preset)}
                                >
                                    Pour {preset.label}
                                </button>
                            ))}
                        </div>

                        <div className="small text-uppercase mb-2" style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}>
                            3. Click Ingredients to Pour
                        </div>
                        <input
                            className="form-control form-control-sm mb-2"
                            placeholder="Filter ingredients..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                        <div className="d-flex flex-wrap gap-1 mb-3">
                            {KIND_TABS.map((tab) => (
                                <button
                                    key={tab.key || 'all'}
                                    type="button"
                                    className={`btn btn-sm ${kindFilter === tab.key ? 'btn-dark' : 'btn-outline-secondary'}`}
                                    style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '999px' }}
                                    onClick={() => setKindFilter(tab.key)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="row g-2" style={{ maxHeight: '340px', overflowY: 'auto' }}>
                            {filteredIngredients.map((ing) => {
                                const step = defaultStep(ing.kind)
                                const visual = getIngredientVisual(ing.name, ing.kind)
                                const hex = rgbToHex(visual.rgb)
                                return (
                                    <div className="col-sm-6 col-md-4" key={ing.id}>
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary w-100 text-start p-2 d-flex align-items-center gap-2"
                                            style={{ borderRadius: '10px', background: 'rgba(12,11,14,0.65)' }}
                                            onClick={() => pourIngredient(ing)}
                                        >
                                            <span
                                                className="drink-dot"
                                                style={{
                                                    width: '12px',
                                                    height: '12px',
                                                    background: hex,
                                                    boxShadow: `0 0 8px ${hex}88`,
                                                }}
                                            />
                                            <span className="d-flex flex-column overflow-hidden">
                                                <span className="text-truncate" style={{ color: 'var(--text)', fontSize: '0.82rem', fontWeight: 600 }}>
                                                    {ing.name}
                                                </span>
                                                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                                    +{step.quantity} {step.unit} · {ing.kind}
                                                </span>
                                            </span>
                                        </button>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>

                <div className="col-lg-5" style={{ position: 'sticky', top: '84px' }}>
                    <CocktailGlass
                        items={poured}
                        glass={glass}
                        title="Your Custom Pour"
                    />

                    {poured.length > 0 && (
                        <div className="surface-panel p-3 mt-3">
                            <div className="small text-muted mb-2">Current Mix (click × to remove)</div>
                            <div className="d-flex flex-column gap-1">
                                {poured.map((row) => (
                                    <div
                                        key={row.ingredient_id}
                                        className="d-flex justify-content-between align-items-center px-2 py-1 rounded"
                                        style={{ background: 'rgba(12,11,14,0.55)', border: '1px solid var(--border)', fontSize: '0.84rem' }}
                                    >
                                        <span>{row.name}</span>
                                        <div className="d-flex align-items-center gap-2">
                                            <span style={{ color: 'var(--accent)', fontFamily: 'Consolas, monospace' }}>
                                                {row.quantity} {row.unit}
                                            </span>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-danger py-0 px-1"
                                                style={{ fontSize: '0.72rem' }}
                                                onClick={() => removePoured(row.ingredient_id)}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}

export default MixStudio