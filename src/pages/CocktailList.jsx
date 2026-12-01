import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCocktails } from '../api'

function CocktailList() {
    const [cocktails, setCocktails] = useState([])
    const [categories, setCategories] = useState([])
    const [query, setQuery] = useState('')
    const [category, setCategory] = useState('')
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
                setError('')
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [query, category])

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h1 className="h3 mb-0">Cocktails</h1>
                <Link className="btn btn-dark" to="/cocktails/new">Add cocktail</Link>
            </div>

            <div className="row g-2 mb-3">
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
                    {cocktails.map((cocktail) => (
                        <div className="col-md-4" key={cocktail.id}>
                            <div className="card h-100">
                                {cocktail.image_url && (
                                    <img
                                        src={cocktail.image_url}
                                        className="card-img-top"
                                        alt={cocktail.name}
                                        style={{ aspectRatio: '4 / 3', objectFit: 'cover' }}
                                    />
                                )}
                                <div className="card-body d-flex flex-column">
                                    <h2 className="h5 card-title">{cocktail.name}</h2>
                                    <p className="card-text small text-muted mb-3">
                                        {cocktail.category || 'Uncategorised'}
                                    </p>
                                    <Link
                                        className="btn btn-sm btn-outline-dark mt-auto"
                                        to={`/cocktails/${cocktail.id}`}
                                    >
                                        View Recipe
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </>
    )
}

export default CocktailList