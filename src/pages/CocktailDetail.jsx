import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteCocktail, getCocktail, scaleCocktail } from '../api'
import CocktailGlass from '../components/CocktailGlass'
import { getDrinkColor, setAmbientDrinkColor } from '../drinkColors'

const QUICK_SERVINGS = [1, 2, 3, 4]

function CocktailDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [cocktail, setCocktail] = useState(null)
    const [scaled, setScaled] = useState(null)
    const [servings, setServings] = useState(1)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getCocktail(id)
            .then((data) => {
                setCocktail(data)
                setAmbientDrinkColor(getDrinkColor(data))
                setError('')
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [id])

    function runScale(targetServings) {
        scaleCocktail(id, targetServings)
            .then((data) => {
                setScaled(data)
                setError('')
            })
            .catch((err) => setError(err.message))
    }

    function handleScale() {
        runScale(servings)
    }

    function handleQuickServing(count) {
        setServings(count)
        runScale(count)
    }

    function handleDelete() {
        if (!window.confirm(`Delete "${cocktail.name}"?`)) {
            return
        }
        deleteCocktail(id)
            .then(() => navigate('/'))
            .catch((err) => setError(err.message))
    }

    if (loading) {
        return <p className="text-muted">Loading...</p>
    }

    if (!cocktail) {
        return <div className="alert alert-danger">{error || 'Cocktail not found'}</div>
    }

    const drinkColor = getDrinkColor(cocktail)
    const items = scaled
        ? scaled.items.map((item) => ({ name: item.ingredient, amount: item.amount, ml: item.millilitres }))
        : cocktail.items.map((item) => ({ name: item.ingredient.name, amount: `${item.quantity} ${item.unit}`, ml: null }))

    const glassItems = cocktail.items.map((item) => ({
        name: item.ingredient.name,
        kind: item.ingredient.kind,
        quantity: item.quantity * (scaled ? servings : 1),
        unit: item.unit,
    }))

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div className="d-flex align-items-center gap-2">
                    <span
                        className="drink-dot"
                        style={{
                            width: '12px',
                            height: '12px',
                            background: drinkColor,
                            boxShadow: `0 0 12px ${drinkColor}`,
                        }}
                    />
                    <h1 className="h2 mb-0">{cocktail.name}</h1>
                </div>
                <div className="d-flex gap-2">
                    <Link className="btn btn-outline-dark btn-sm" to={`/cocktails/${id}/edit`}>Edit</Link>
                    <button className="btn btn-outline-danger btn-sm" onClick={handleDelete}>Delete</button>
                    <Link className="btn btn-outline-secondary btn-sm" to="/">Back to list</Link>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="surface-panel p-4 mb-4">
                <div className="row g-4 align-items-center">
                    {cocktail.image_url && (
                        <div className="col-md-5">
                            <img
                                src={cocktail.image_url}
                                alt={cocktail.name}
                                className="img-fluid rounded-3 w-100"
                                style={{ maxHeight: '260px', objectFit: 'cover' }}
                            />
                        </div>
                    )}
                    <div className={cocktail.image_url ? 'col-md-7' : 'col-12'}>
                        <p className="text-muted small text-uppercase mb-2" style={{ letterSpacing: '0.8px' }}>
                            {cocktail.glass || 'No glass'} · {cocktail.category || 'Uncategorised'}
                        </p>
                        <p className="mb-4">{cocktail.instructions}</p>

                        <div className="d-flex flex-wrap align-items-end gap-2">
                            <div>
                                <label className="form-label small text-muted mb-1" htmlFor="servings">Servings</label>
                                <input
                                    id="servings"
                                    type="number"
                                    min="1"
                                    max="50"
                                    className="form-control form-control-sm"
                                    style={{ width: '90px' }}
                                    value={servings}
                                    onChange={(event) => setServings(Number(event.target.value))}
                                />
                            </div>
                            <button className="btn btn-dark btn-sm px-3" onClick={handleScale}>Scale</button>
                            <div className="btn-group btn-group-sm" role="group" aria-label="Quick serving presets">
                                {QUICK_SERVINGS.map((count) => (
                                    <button
                                        key={count}
                                        type="button"
                                        className={`btn ${scaled && servings === count ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        onClick={() => handleQuickServing(count)}
                                    >
                                        {count}×
                                    </button>
                                ))}
                            </div>
                            {scaled && (
                                <button className="btn btn-outline-secondary btn-sm" onClick={() => setScaled(null)}>Reset</button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4 align-items-start">
                <div className="col-lg-7">
                    <div className="surface-panel p-4">
                        <h2 className="h5 mb-3">Ingredients</h2>
                        <table className="table mb-0">
                            <thead>
                                <tr>
                                    <th>Ingredient</th>
                                    <th>Amount</th>
                                    <th>Millilitres</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item, index) => (
                                    <tr key={index}>
                                        <td>{item.name}</td>
                                        <td>{item.amount}</td>
                                        <td>{item.ml === null ? '-' : item.ml}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="col-lg-5">
                    <CocktailGlass
                        items={glassItems}
                        glass={cocktail.glass}
                        title={scaled ? `${servings}× Scaled Pour` : 'Standard Pour'}
                        fallbackColor={drinkColor}
                        syncAmbient={false}
                        autoSequence
                    />
                </div>
            </div>
        </>
    )
}

export default CocktailDetail