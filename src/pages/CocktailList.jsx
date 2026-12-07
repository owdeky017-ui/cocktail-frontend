import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCocktails } from '../api'
import { getDrinkColor, setAmbientDrinkColor } from '../drinkColors'

function formatGlassLabel(glass) {
    if (!glass || !glass.trim()) return 'Classic serve'
    const text = glass.trim()
    if (/(glass|mug|flute|cup|tumbler|snifter)/i.test(text)) {
        return text
    }
    return `${text} glass`
}

function CocktailList() {
    const navigate = useNavigate()
    const [cocktails, setCocktails] = useState([])
    const [categories, setCategories] = useState([])
    const [query, setQuery] = useState('')
    const [category, setCategory] = useState('')
    const [activeSwatch, setActiveSwatch] = useState({ name: 'Negroni', color: '#B3202A' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let cancelled = false
        getCocktails(query, category)
            .then((data) => {
                if (cancelled) return
                setCocktails(data)
                if (!query && !category) {
                    const unique = [...new Set(data.map((c) => c.category).filter(Boolean))].sort()
                    setCategories(unique)
                }
                if (data.length > 0) {
                    const firstColor = getDrinkColor(data[0])
                    setActiveSwatch({ name: data[0].name, color: firstColor })
                    setAmbientDrinkColor(firstColor)
                }
                setError('')
            })
            .catch((err) => {
                if (!cancelled) setError(err.message)
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [query, category])

    function handleCardHover(cocktail, color) {
        setActiveSwatch({ name: cocktail.name, color })
        setAmbientDrinkColor(color)
    }

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                <div>
                    <h1 className="h2 mb-1">Cocktails</h1>
                    <p className="text-muted small mb-0">
                        Hover any drink to shift the room glow to its pour color.
                    </p>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <span className="swatch-pill d-none d-sm-inline-flex" title="Current background ambient glow color">
                        <span
                            className="drink-dot"
                            style={{
                                background: activeSwatch.color,
                                boxShadow: `0 0 10px ${activeSwatch.color}`,
                            }}
                        />
                        <span>Ambient glow:</span>
                        <span style={{ color: 'var(--text)', fontWeight: 500 }}>{activeSwatch.name}</span>
                    </span>
                    <Link className="btn btn-dark btn-sm px-3" to="/cocktails/new">Add cocktail</Link>
                </div>
            </div>

            <div className="row g-2 mb-4">
                <div className="col-md-8">
                    <input
                        className="form-control"
                        placeholder="Search by name or ingredient"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value)
                            setLoading(true)
                        }}
                    />
                </div>
                <div className="col-md-4">
                    <select
                        className="form-select"
                        aria-label="Filter by category"
                        value={category}
                        onChange={(event) => {
                            setCategory(event.target.value)
                            setLoading(true)
                        }}
                    >
                        <option value="">All categories</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>
            </div>

            {error ? (
                <div className="alert alert-danger">{error}</div>
            ) : loading ? (
                <p className="text-muted">Loading...</p>
            ) : cocktails.length === 0 ? (
                <p className="text-muted">No cocktails found.</p>
            ) : (
                <div className="cocktail-grid">
                    {cocktails.map((cocktail, index) => {
                        const drinkColor = getDrinkColor(cocktail)
                        const previewItems = (cocktail.items || []).slice(0, 3)
                        return (
                            <div
                                key={cocktail.id}
                                className="card card-clickable h-100 card-stagger"
                                style={{
                                    '--card-color': drinkColor,
                                    animationDelay: `${Math.min(index, 10) * 55}ms`,
                                }}
                                onMouseEnter={() => handleCardHover(cocktail, drinkColor)}
                                onClick={() => navigate(`/cocktails/${cocktail.id}`)}
                            >
                                {cocktail.image_url && (
                                    <div className="drink-media">
                                        <span className="drink-color-pill">
                                            <span
                                                className="drink-dot"
                                                style={{
                                                    background: drinkColor,
                                                    boxShadow: `0 0 8px ${drinkColor}`,
                                                }}
                                            />
                                            {cocktail.category || 'Signature'}
                                        </span>
                                        <img src={cocktail.image_url} alt={cocktail.name} loading="lazy" />
                                    </div>
                                )}
                                <div className="card-body d-flex flex-column p-3">
                                    <h2 className="h5 card-title mb-1">{cocktail.name}</h2>
                                    <p className="card-text small text-muted mb-2">
                                        {formatGlassLabel(cocktail.glass)}
                                    </p>
                                    {previewItems.length > 0 && (
                                        <div className="d-flex flex-wrap gap-1 mb-3">
                                            {previewItems.map((item) => (
                                                <span className="ing-tag" key={item.id}>
                                                    {item.ingredient.name}
                                                </span>
                                            ))}
                                            {cocktail.items.length > 3 && (
                                                <span className="ing-tag">+{cocktail.items.length - 3}</span>
                                            )}
                                        </div>
                                    )}
                                    <div className="d-flex gap-2 mt-auto">
                                        <Link
                                            className="btn btn-sm card-view-btn flex-grow-1"
                                            to={`/cocktails/${cocktail.id}`}
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            View Recipe
                                        </Link>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-secondary"
                                            title={`Pour ${cocktail.name} in Mix Studio`}
                                            onClick={(event) => {
                                                event.stopPropagation()
                                                navigate('/studio', { state: { cocktail } })
                                            }}
                                        >
                                            Mix it
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </>
    )
}

export default CocktailList