import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCocktails } from '../api'
import { getDrinkColor, setAmbientDrinkColor } from '../drinkColors'

function CocktailList() {
    const [cocktails, setCocktails] = useState([])
    const [categories, setCategories] = useState([])
    const [query, setQuery] = useState('')
    const [category, setCategory] = useState('')
    const [activeSwatch, setActiveSwatch] = useState({ name: 'Negroni', color: '#B3202A' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getCocktails(query, category)
            .then((data) => {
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
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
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
                    <span className="swatch-pill d-none d-sm-inline-flex">
                        <span
                            className="drink-dot"
                            style={{
                                background: activeSwatch.color,
                                boxShadow: `0 0 10px ${activeSwatch.color}`,
                            }}
                        />
                        <span style={{ color: 'var(--text)' }}>{activeSwatch.name}</span>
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
                <div className="row g-3">
                    {cocktails.map((cocktail, index) => {
                        const drinkColor = getDrinkColor(cocktail)
                        const previewItems = (cocktail.items || []).slice(0, 3)
                        return (
                            <div className="col-sm-6 col-lg-3" key={cocktail.id}>
                                <div
                                    className="card h-100 card-stagger"
                                    style={{
                                        '--card-color': drinkColor,
                                        animationDelay: `${Math.min(index, 10) * 55}ms`,
                                    }}
                                    onMouseEnter={() => handleCardHover(cocktail, drinkColor)}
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
                                                {cocktail.category || 'Uncategorised'}
                                            </span>
                                            <img src={cocktail.image_url} alt={cocktail.name} loading="lazy" />
                                        </div>
                                    )}
                                    <div className="card-body d-flex flex-column p-3">
                                        <h2 className="h5 card-title mb-1">{cocktail.name}</h2>
                                        <p className="card-text small text-muted mb-2">
                                            {cocktail.glass ? `${cocktail.glass} glass` : 'Classic serve'}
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
                                        <Link
                                            className="btn btn-sm btn-outline-dark mt-auto"
                                            to={`/cocktails/${cocktail.id}`}
                                        >
                                            View Recipe
                                        </Link>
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