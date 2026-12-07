import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getIngredients, suggestCocktails } from '../api'
import { getDrinkColor, setAmbientDrinkColor } from '../drinkColors'

const STORAGE_KEY = 'cocktail-cabinet'

function readCabinet() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY)
        const parsed = stored ? JSON.parse(stored) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

function Suggestions() {
    const [ingredients, setIngredients] = useState([])
    const [selected, setSelected] = useState(readCabinet)
    const [search, setSearch] = useState('')
    const [results, setResults] = useState([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const initialSelected = readCabinet()
        const requests = [getIngredients()]
        if (initialSelected.length > 0) {
            requests.push(suggestCocktails(initialSelected))
        }

        Promise.all(requests)
            .then(([ingredientData, suggestionData]) => {
                setIngredients(ingredientData)
                if (suggestionData) {
                    setResults(suggestionData)
                    if (suggestionData.length > 0) {
                        setAmbientDrinkColor(getDrinkColor(suggestionData[0]))
                    }
                }
                setError('')
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [])

    function toggle(name) {
        if (selected.includes(name)) {
            setSelected(selected.filter((item) => item !== name))
        } else {
            setSelected([...selected, name])
        }
    }

    function handleSuggest() {
        if (selected.length === 0) {
            setResults([])
            setError('Select at least one ingredient')
            return
        }
        suggestCocktails(selected)
            .then((data) => {
                setResults(data)
                if (data.length > 0) {
                    setAmbientDrinkColor(getDrinkColor(data[0]))
                }
                setError('')
            })
            .catch((err) => setError(err.message))
    }

    if (loading) {
        return <p className="text-muted">Loading...</p>
    }

    const q = search.trim().toLowerCase()
    const visibleIngredients = ingredients.filter((ing) => !q || ing.name.toLowerCase().includes(q))

    return (
        <>
            <div className="mb-3">
                <h1 className="h2 mb-1">Suggestions</h1>
                <p className="text-muted small mb-0">
                    Search and tick ingredients you have to rank cocktails by match ratio and see what is missing.
                </p>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="row g-4 align-items-start">
                <div className="col-md-5">
                    <div className="surface-panel p-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <h2 className="h6 text-muted mb-0">What do you have?</h2>
                            <span className="small" style={{ color: 'var(--accent)' }}>
                                {selected.length} selected
                            </span>
                        </div>

                        <input
                            className="form-control form-control-sm mb-2"
                            placeholder="Search ingredients..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />

                        {selected.length > 0 && (
                            <div className="d-flex flex-wrap gap-1 mb-2">
                                {selected.map((name) => (
                                    <button
                                        key={name}
                                        type="button"
                                        className="btn btn-sm py-0 px-2"
                                        style={{
                                            fontSize: '0.72rem',
                                            borderRadius: '999px',
                                            background: 'color-mix(in srgb, var(--accent) 18%, var(--surface))',
                                            border: '1px solid var(--accent)',
                                            color: 'var(--text)',
                                        }}
                                        onClick={() => toggle(name)}
                                    >
                                        {name} ×
                                    </button>
                                ))}
                            </div>
                        )}

                        <div
                            className="border rounded p-2 mb-3"
                            style={{ maxHeight: '320px', overflowY: 'auto', background: 'rgba(12,11,14,0.45)' }}
                        >
                            {visibleIngredients.length === 0 ? (
                                <p className="text-muted small mb-0 p-2">No matching ingredients.</p>
                            ) : (
                                visibleIngredients.map((ingredient) => (
                                    <div className="form-check py-1" key={ingredient.id}>
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            id={`ingredient-${ingredient.id}`}
                                            checked={selected.includes(ingredient.name)}
                                            onChange={() => toggle(ingredient.name)}
                                        />
                                        <label
                                            className="form-check-label small"
                                            htmlFor={`ingredient-${ingredient.id}`}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            {ingredient.name}
                                        </label>
                                    </div>
                                ))
                            )}
                        </div>
                        <button className="btn btn-dark w-100" onClick={handleSuggest}>
                            Find cocktails
                        </button>
                    </div>
                </div>

                <div className="col-md-7">
                    <div className="surface-panel p-3">
                        <h2 className="h6 text-muted mb-3">Best matches</h2>
                        {results.length === 0 ? (
                            <p className="text-muted small mb-0">Nothing yet. Pick ingredients on the left and click Find cocktails.</p>
                        ) : (
                            <table className="table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Cocktail</th>
                                        <th style={{ width: '90px' }}>Match</th>
                                        <th style={{ width: '74px' }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.map((result) => {
                                        const pct = Math.round(result.score * 100)
                                        const drinkColor = getDrinkColor(result)
                                        const matched = result.matched_ingredients || []
                                        const missing = result.missing_ingredients || []
                                        return (
                                            <tr
                                                key={result.id}
                                                onMouseEnter={() => setAmbientDrinkColor(drinkColor)}
                                            >
                                                <td>
                                                    <div className="d-flex align-items-start gap-2">
                                                        {result.image_url && (
                                                            <img
                                                                src={result.image_url}
                                                                alt={result.name}
                                                                style={{
                                                                    width: '44px',
                                                                    height: '44px',
                                                                    objectFit: 'cover',
                                                                    borderRadius: '8px',
                                                                    flexShrink: 0,
                                                                }}
                                                            />
                                                        )}
                                                        <div className="w-100">
                                                            <div className="fw-semibold">{result.name}</div>
                                                            <div
                                                                className="progress my-1"
                                                                style={{ height: '4px', background: 'rgba(232,220,196,0.12)' }}
                                                            >
                                                                <div
                                                                    className="progress-bar"
                                                                    style={{
                                                                        width: `${pct}%`,
                                                                        background: pct === 100 ? '#4FA872' : drinkColor,
                                                                    }}
                                                                />
                                                            </div>
                                                            {(matched.length > 0 || missing.length > 0) && (
                                                                <div className="d-flex flex-wrap gap-1 mt-1">
                                                                    {matched.map((ing) => (
                                                                        <span
                                                                            key={`have-${ing}`}
                                                                            className="ing-tag"
                                                                            style={{
                                                                                borderColor: 'rgba(79,168,114,0.45)',
                                                                                color: '#8ee0ad',
                                                                            }}
                                                                        >
                                                                            ✓ {ing}
                                                                        </span>
                                                                    ))}
                                                                    {missing.map((ing) => (
                                                                        <span
                                                                            key={`miss-${ing}`}
                                                                            className="ing-tag"
                                                                            style={{
                                                                                borderColor: 'rgba(240,138,138,0.4)',
                                                                                color: '#f4a2a2',
                                                                            }}
                                                                        >
                                                                            Missing: {ing}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ fontWeight: 600, color: pct === 100 ? '#8ee0ad' : 'var(--accent)' }}>
                                                    {pct}%
                                                </td>
                                                <td>
                                                    <Link className="btn btn-sm btn-outline-dark" to={`/cocktails/${result.id}`}>
                                                        View
                                                    </Link>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}

export default Suggestions