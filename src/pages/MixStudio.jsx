import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getIngredients } from '../api'
import CocktailGlass from '../components/CocktailGlass'
import { getIngredientVisual } from '../drinkColors'

const SAVED_MIXES_KEY = 'cocktail-saved-mixes'
const CABINET_KEY = 'cocktail-cabinet'

const GLASS_OPTIONS = [
    { key: 'Rocks', label: 'Rocks (270 ml)' },
    { key: 'Coupe', label: 'Coupe (160 ml)' },
    { key: 'Highball', label: 'Highball (320 ml)' },
    { key: 'Cocktail glass', label: 'Cocktail (150 ml)' },
]

// 7 grouped tabs so the filter bar stays on a single clean row
const KIND_TABS = [
    { key: 'all', label: 'All', kinds: null },
    { key: 'base', label: 'Spirits', kinds: ['base'] },
    { key: 'liqueur', label: 'Liqueurs', kinds: ['liqueur'] },
    { key: 'juice', label: 'Juices', kinds: ['juice'] },
    { key: 'syrup', label: 'Syrups', kinds: ['syrup'] },
    { key: 'mixers', label: 'Mixers & Dairy', kinds: ['mixer', 'sparkling', 'dairy'] },
    { key: 'accents', label: 'Bitters & Garnish', kinds: ['bitter', 'seasoning', 'garnish', 'other'] },
]

const EQUIVALENT_GROUPS = [
    ['kahlua', 'coffee liqueur'],
    ['cointreau', 'triple sec'],
    ['light rum', 'white rum', 'silver rum'],
    ['prosecco', 'champagne'],
    ['ginger beer', 'ginger ale'],
    ['bourbon', 'blended whiskey', 'whiskey'],
]

const PRESETS = [
    {
        label: 'Negroni',
        glass: 'Rocks',
        withIce: true,
        recipe: [
            { name: 'Gin', quantity: 30, unit: 'ml' },
            { name: 'Campari', quantity: 30, unit: 'ml' },
            { name: 'Sweet Vermouth', quantity: 30, unit: 'ml' },
        ],
    },
    {
        label: 'Gin Sour',
        glass: 'Coupe',
        withIce: false,
        recipe: [
            { name: 'Gin', quantity: 50, unit: 'ml' },
            { name: 'Lemon juice', quantity: 25, unit: 'ml' },
            { name: 'Simple Syrup', quantity: 15, unit: 'ml' },
        ],
    },
    {
        label: 'Gin Tonic',
        glass: 'Highball',
        withIce: true,
        recipe: [
            { name: 'Gin', quantity: 50, unit: 'ml' },
            { name: 'Tonic Water', quantity: 150, unit: 'ml' },
        ],
    },
]

function mapToStudioGlass(rawGlass = '') {
    const lower = (rawGlass || '').toLowerCase()
    if (lower.includes('martini') || lower.includes('cocktail')) return 'Cocktail glass'
    if (lower.includes('coupe')) return 'Coupe'
    if (lower.includes('highball') || lower.includes('collins') || lower.includes('wine') || lower.includes('mug')) {
        return 'Highball'
    }
    return 'Rocks'
}

function defaultStep(kind, name = '') {
    const lower = name.toLowerCase()
    if (lower.includes('tabasco') || lower.includes('worcestershire') || kind === 'bitter') {
        return { quantity: 2, unit: 'dash' }
    }
    if (kind === 'seasoning') {
        return { quantity: 1, unit: 'pinch' }
    }
    if (kind === 'base' || kind === 'liqueur' || kind === 'dairy') {
        return { quantity: 30, unit: 'ml' }
    }
    if (kind === 'juice') return { quantity: 25, unit: 'ml' }
    if (kind === 'syrup') return { quantity: 15, unit: 'ml' }
    if (kind === 'mixer' || kind === 'sparkling') return { quantity: 50, unit: 'ml' }
    if (kind === 'garnish') return { quantity: 1, unit: 'piece' }
    return { quantity: 30, unit: 'ml' }
}

function adjustIncrement(unit) {
    if (unit === 'ml') return 10
    if (unit === 'oz') return 0.5
    return 1
}

function rgbToHex([r, g, b]) {
    return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function readJsonList(key) {
    try {
        const stored = localStorage.getItem(key)
        const parsed = stored ? JSON.parse(stored) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

function isInCabinet(name, cabinetSet) {
    const key = name.trim().toLowerCase()
    if (cabinetSet.has(key)) return true
    for (const group of EQUIVALENT_GROUPS) {
        if (group.includes(key) && group.some((alias) => cabinetSet.has(alias))) {
            return true
        }
    }
    return false
}

function MixStudio() {
    const navigate = useNavigate()
    const location = useLocation()
    const [ingredients, setIngredients] = useState([])
    const [glass, setGlass] = useState('Rocks')
    const [withIce, setWithIce] = useState(true)
    const [tabKey, setTabKey] = useState('all')
    const [search, setSearch] = useState('')
    const [poured, setPoured] = useState([])
    const [mixName, setMixName] = useState('')
    const [savedMixes, setSavedMixes] = useState(() => readJsonList(SAVED_MIXES_KEY))
    const [cabinetNames] = useState(() => readJsonList(CABINET_KEY))
    const [saveNotice, setSaveNotice] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const presetTimersRef = useRef([])

    function clearPresetTimers() {
        presetTimersRef.current.forEach((t) => clearTimeout(t))
        presetTimersRef.current = []
    }

    function sequencePour(targetGlass, rows, iceFlag) {
        clearPresetTimers()
        setGlass(targetGlass)
        setWithIce(Boolean(iceFlag))
        setPoured([])

        rows.forEach((row, index) => {
            const timer = setTimeout(() => {
                setPoured((prev) => [...prev, row])
            }, index * 760 + 120)
            presetTimersRef.current.push(timer)
        })
    }

    useEffect(() => {
        getIngredients()
            .then((data) => {
                setIngredients(data)
                setError('')

                const incoming = location.state?.cocktail
                if (incoming && incoming.items?.length > 0) {
                    const targetGlass = mapToStudioGlass(incoming.glass)
                    const iceFlag = /rocks|old-fashioned|highball|collins|mug/i.test(incoming.glass || '')
                    const rows = incoming.items
                        .filter((row) => row.ingredient.name.trim().toLowerCase() !== 'ice')
                        .map((row) => ({
                            ingredient_id: row.ingredient.id,
                            name: row.ingredient.name,
                            kind: row.ingredient.kind,
                            quantity: row.quantity,
                            unit: row.unit,
                        }))
                    setMixName(incoming.name || '')
                    sequencePour(targetGlass, rows, iceFlag)
                }
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))

        return () => clearPresetTimers()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    function pourIngredient(ingredient) {
        const step = defaultStep(ingredient.kind, ingredient.name)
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

    function adjustPoured(ingredientId, direction) {
        setPoured((prev) =>
            prev
                .map((row) => {
                    if (row.ingredient_id !== ingredientId) return row
                    const delta = adjustIncrement(row.unit) * direction
                    const nextQty = Math.round((row.quantity + delta) * 100) / 100
                    return { ...row, quantity: nextQty }
                })
                .filter((row) => row.quantity > 0)
        )
    }

    function removePoured(ingredientId) {
        setPoured((prev) => prev.filter((row) => row.ingredient_id !== ingredientId))
    }

    function applyPreset(preset) {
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

        setMixName(preset.label)
        sequencePour(preset.glass, matchedSteps, preset.withIce)
    }

    function handleSaveMix() {
        const title = mixName.trim()
        if (poured.length === 0 || !title) return
        const entry = {
            id: Date.now(),
            name: title,
            glass,
            withIce,
            items: poured,
            savedAt: new Date().toLocaleDateString(),
        }
        const next = [entry, ...savedMixes]
        setSavedMixes(next)
        localStorage.setItem(SAVED_MIXES_KEY, JSON.stringify(next))
        setMixName('')
        setSaveNotice(`Saved "${title}" to My Mixes below.`)
        setTimeout(() => setSaveNotice(''), 2600)
    }

    function loadSavedMix(mix) {
        setMixName(mix.name)
        sequencePour(mix.glass, mix.items, mix.withIce)
    }

    function deleteSavedMix(mixId) {
        const next = savedMixes.filter((m) => m.id !== mixId)
        setSavedMixes(next)
        localStorage.setItem(SAVED_MIXES_KEY, JSON.stringify(next))
    }

    function handleAddToMenu(source = null) {
        const targetItems = source ? source.items : poured
        const targetGlass = source ? source.glass : glass
        const targetName = source ? source.name : mixName.trim()
        if (targetItems.length === 0 || !targetName) return
        navigate('/cocktails/new', {
            state: {
                draft: {
                    name: targetName,
                    glass: targetGlass,
                    category: 'Signature',
                    items: targetItems.map((row) => ({
                        ingredient_id: String(row.ingredient_id),
                        quantity: String(row.quantity),
                        unit: row.unit === 'pinch' ? 'piece' : row.unit,
                    })),
                },
            },
        })
    }

    if (loading) {
        return <p className="text-muted">Loading...</p>
    }

    const cabinetSet = new Set(cabinetNames.map((n) => n.trim().toLowerCase()))
    const studioIngredients = ingredients.filter((ing) => ing.name.trim().toLowerCase() !== 'ice')
    const activeTab = KIND_TABS.find((t) => t.key === tabKey) || KIND_TABS[0]

    const filteredIngredients = studioIngredients.filter((ing) => {
        const matchKind = !activeTab.kinds || activeTab.kinds.includes(ing.kind || 'other')
        const matchText = !search.trim() || ing.name.toLowerCase().includes(search.trim().toLowerCase())
        return matchKind && matchText
    })

    const canSave = poured.length > 0 && mixName.trim().length > 0
    const disabledStyle = {
        opacity: 0.72,
        borderColor: 'rgba(232, 220, 196, 0.28)',
        color: 'var(--text-muted)',
        cursor: 'not-allowed',
    }

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                <div>
                    <h1 className="h2 mb-1">Mix Studio</h1>
                    <p className="text-muted small mb-0">
                        Pour live, tweak measures, save private drafts in My Mixes below, or publish to the Cocktails menu.
                    </p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        disabled={poured.length === 0}
                        style={poured.length === 0 ? disabledStyle : undefined}
                        onClick={() => setPoured([])}
                    >
                        Clear glass
                    </button>
                    <button
                        type="button"
                        className={`btn btn-sm px-3 ${canSave ? 'btn-dark' : 'btn-outline-secondary'}`}
                        disabled={!canSave}
                        style={!canSave ? disabledStyle : undefined}
                        title={canSave ? 'Publish this recipe to the Cocktails menu' : 'Pour ingredients and enter a mix name first'}
                        onClick={() => handleAddToMenu()}
                    >
                        Add to Cocktails Menu
                    </button>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}
            {saveNotice && (
                <div
                    className="alert py-2 small"
                    style={{
                        background: 'rgba(201,162,75,0.14)',
                        border: '1px solid rgba(201,162,75,0.4)',
                        color: 'var(--text)',
                    }}
                >
                    {saveNotice}
                </div>
            )}

            <div className="row g-4 align-items-start">
                <div className="col-lg-7">
                    <div className="surface-panel p-4">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                            <div className="small text-uppercase" style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}>
                                1. Glassware &amp; Ice
                            </div>
                            <div className="d-inline-flex align-items-center gap-2">
                                <span className="small text-muted" style={{ fontSize: '0.76rem' }}>Ice</span>
                                <div className="btn-group btn-group-sm" role="group" aria-label="Toggle ice">
                                    <button
                                        type="button"
                                        className={`btn py-0 px-2 ${withIce ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        style={{ fontSize: '0.74rem' }}
                                        aria-pressed={withIce}
                                        onClick={() => setWithIce(true)}
                                    >
                                        On
                                    </button>
                                    <button
                                        type="button"
                                        className={`btn py-0 px-2 ${!withIce ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        style={{ fontSize: '0.74rem' }}
                                        aria-pressed={!withIce}
                                        onClick={() => setWithIce(false)}
                                    >
                                        Off
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="row g-2 mb-4">
                            {GLASS_OPTIONS.map((opt) => (
                                <div className="col-6 col-sm-3" key={opt.key}>
                                    <button
                                        type="button"
                                        className={`btn btn-sm w-100 ${glass === opt.key ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        style={{ fontSize: '0.76rem' }}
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

                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <div className="small text-uppercase" style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}>
                                3. Click Ingredients to Pour
                            </div>
                            {cabinetNames.length > 0 && (
                                <span className="small text-muted" style={{ fontSize: '0.72rem' }}>
                                    Gold badge = in My Cabinet
                                </span>
                            )}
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
                                    key={tab.key}
                                    type="button"
                                    className={`btn btn-sm ${tabKey === tab.key ? 'btn-dark' : 'btn-outline-secondary'}`}
                                    style={{ fontSize: '0.72rem', padding: '2px 9px', borderRadius: '999px' }}
                                    onClick={() => setTabKey(tab.key)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="row g-2" style={{ maxHeight: '340px', overflowY: 'auto' }}>
                            {filteredIngredients.map((ing) => {
                                const step = defaultStep(ing.kind, ing.name)
                                const visual = getIngredientVisual(ing.name, ing.kind)
                                const hex = rgbToHex(visual.rgb)
                                const owned = isInCabinet(ing.name, cabinetSet)
                                return (
                                    <div className="col-sm-6 col-md-4" key={ing.id}>
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary w-100 text-start p-2 d-flex align-items-center gap-2"
                                            style={{
                                                borderRadius: '10px',
                                                background: 'rgba(12,11,14,0.65)',
                                                borderColor: owned
                                                    ? 'color-mix(in srgb, var(--accent) 45%, var(--border))'
                                                    : undefined,
                                            }}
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
                                            <span className="d-flex flex-column overflow-hidden flex-grow-1">
                                                <span className="d-flex align-items-center justify-content-between gap-1">
                                                    <span className="text-truncate" style={{ color: 'var(--text)', fontSize: '0.82rem', fontWeight: 600 }}>
                                                        {ing.name}
                                                    </span>
                                                    {owned && (
                                                        <span
                                                            style={{
                                                                fontSize: '0.62rem',
                                                                color: 'var(--accent)',
                                                                border: '1px solid color-mix(in srgb, var(--accent) 55%, transparent)',
                                                                borderRadius: '999px',
                                                                padding: '0 5px',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            In bar
                                                        </span>
                                                    )}
                                                </span>
                                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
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

                <div className="col-lg-5 sticky-desktop">
                    <CocktailGlass
                        items={poured}
                        glass={glass}
                        title={mixName.trim() || 'Your Custom Pour'}
                        showItemTags={false}
                        withIce={withIce}
                    />

                    {poured.length > 0 && (
                        <div className="surface-panel p-3 mt-3">
                            <div className="small text-muted mb-2">Current Mix</div>
                            <div className="d-flex flex-column gap-1 mb-3">
                                {poured.map((row) => {
                                    const hex = rgbToHex(getIngredientVisual(row.name, row.kind).rgb)
                                    return (
                                        <div
                                            key={row.ingredient_id}
                                            className="d-flex justify-content-between align-items-center gap-2 px-2 py-1 rounded"
                                            style={{ background: 'rgba(12,11,14,0.55)', border: '1px solid var(--border)', fontSize: '0.84rem' }}
                                        >
                                            <span className="d-flex align-items-center gap-2 text-truncate">
                                                <span className="drink-dot" style={{ background: hex }} />
                                                <span className="text-truncate">{row.name}</span>
                                            </span>
                                            <div className="d-flex align-items-center gap-1 flex-shrink-0">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-secondary py-0 px-2"
                                                    aria-label={`Decrease ${row.name}`}
                                                    onClick={() => adjustPoured(row.ingredient_id, -1)}
                                                >
                                                    −
                                                </button>
                                                <span
                                                    className="text-center"
                                                    style={{
                                                        color: 'var(--accent)',
                                                        fontFamily: 'Consolas, monospace',
                                                        minWidth: '62px',
                                                        fontSize: '0.8rem',
                                                    }}
                                                >
                                                    {row.quantity} {row.unit}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-secondary py-0 px-2"
                                                    aria-label={`Increase ${row.name}`}
                                                    onClick={() => adjustPoured(row.ingredient_id, 1)}
                                                >
                                                    +
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger py-0 px-2 ms-1"
                                                    aria-label={`Remove ${row.name}`}
                                                    onClick={() => removePoured(row.ingredient_id)}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            <div className="d-flex gap-2">
                                <input
                                    className="form-control form-control-sm"
                                    placeholder="Name this mix (required to save)"
                                    value={mixName}
                                    onChange={(event) => setMixName(event.target.value)}
                                />
                                <button
                                    type="button"
                                    className="btn btn-outline-dark btn-sm flex-shrink-0"
                                    disabled={!canSave}
                                    style={!canSave ? disabledStyle : undefined}
                                    onClick={handleSaveMix}
                                >
                                    Save to My Mixes
                                </button>
                            </div>
                            <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                {canSave
                                    ? 'Ready to save locally in My Mixes below, or click Add to Cocktails Menu above.'
                                    : 'Enter a mix name above to enable saving and publishing.'}
                            </div>
                        </div>
                    )}

                    <div className="surface-panel p-3 mt-3">
                        <div
                            className="small text-uppercase mb-2"
                            style={{ color: 'var(--accent)', letterSpacing: '1px', fontSize: '0.72rem', fontWeight: 600 }}
                        >
                            My Mixes · Saved Drafts ({savedMixes.length})
                        </div>
                        {savedMixes.length === 0 ? (
                            <p className="text-muted small mb-0">
                                No saved mixes yet. Pour ingredients, enter a name, and click Save to My Mixes.
                            </p>
                        ) : (
                            <div className="d-flex flex-column gap-2">
                                {savedMixes.map((mix) => (
                                    <div
                                        key={mix.id}
                                        className="p-2 rounded"
                                        style={{ background: 'rgba(12,11,14,0.55)', border: '1px solid var(--border)' }}
                                    >
                                        <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                                            <span className="fw-semibold small text-truncate">{mix.name}</span>
                                            <span className="small text-muted" style={{ fontSize: '0.72rem' }}>
                                                {mix.glass}{mix.withIce ? ' · Ice' : ''} · {mix.items.length} items
                                            </span>
                                        </div>
                                        <div className="d-flex flex-wrap gap-1">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-dark py-0 px-2"
                                                style={{ fontSize: '0.74rem' }}
                                                onClick={() => loadSavedMix(mix)}
                                            >
                                                Pour
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-secondary py-0 px-2"
                                                style={{ fontSize: '0.74rem' }}
                                                onClick={() => handleAddToMenu(mix)}
                                            >
                                                Add to Menu
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-danger py-0 px-2 ms-auto"
                                                style={{ fontSize: '0.74rem' }}
                                                onClick={() => deleteSavedMix(mix.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}

export default MixStudio