import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
    createCocktail,
    createIngredient,
    getCocktail,
    getIngredients,
    updateCocktail,
} from '../api'

const UNITS = ['ml', 'oz', 'tsp', 'tbsp', 'dash', 'piece']
const INGREDIENT_KINDS = ['base', 'liqueur', 'juice', 'syrup', 'bitter', 'garnish', 'other']

function emptyRow() {
    return { ingredient_id: '', quantity: '', unit: 'ml' }
}

function CocktailForm() {
    const { id } = useParams()
    const isEdit = Boolean(id)
    const navigate = useNavigate()

    const [ingredients, setIngredients] = useState([])
    const [name, setName] = useState('')
    const [category, setCategory] = useState('')
    const [glass, setGlass] = useState('')
    const [imageUrl, setImageUrl] = useState('')
    const [instructions, setInstructions] = useState('')
    const [items, setItems] = useState([emptyRow()])

    const [newIngredientName, setNewIngredientName] = useState('')
    const [newIngredientKind, setNewIngredientKind] = useState('other')
    const [addingIngredient, setAddingIngredient] = useState(false)

    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const requests = [getIngredients()]
        if (isEdit) {
            requests.push(getCocktail(id))
        }

        Promise.all(requests)
            .then(([ingredientData, cocktailData]) => {
                setIngredients(ingredientData)
                if (cocktailData) {
                    setName(cocktailData.name)
                    setCategory(cocktailData.category || '')
                    setGlass(cocktailData.glass || '')
                    setImageUrl(cocktailData.image_url || '')
                    setInstructions(cocktailData.instructions)
                    setItems(
                        cocktailData.items.length > 0
                            ? cocktailData.items.map((item) => ({
                                ingredient_id: String(item.ingredient.id),
                                quantity: String(item.quantity),
                                unit: item.unit,
                            }))
                            : [emptyRow()]
                    )
                } else {
                    setName('')
                    setCategory('')
                    setGlass('')
                    setImageUrl('')
                    setInstructions('')
                    setItems([emptyRow()])
                }
                setError('')
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [id, isEdit])

    function updateItem(index, field, value) {
        setItems(items.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
    }

    function addItemRow() {
        setItems([...items, emptyRow()])
    }

    function removeItemRow(index) {
        if (items.length === 1) {
            setItems([emptyRow()])
            return
        }
        setItems(items.filter((_, i) => i !== index))
    }

    function handleAddIngredient() {
        const trimmed = newIngredientName.trim()
        if (!trimmed) {
            setError('Enter an ingredient name first')
            return
        }
        setAddingIngredient(true)
        createIngredient({ name: trimmed, kind: newIngredientKind })
            .then((created) => {
                const updated = [...ingredients, created].sort((a, b) => a.name.localeCompare(b.name))
                setIngredients(updated)
                setNewIngredientName('')
                setNewIngredientKind('other')
                setError('')

                const emptyIndex = items.findIndex((row) => !row.ingredient_id)
                if (emptyIndex !== -1) {
                    updateItem(emptyIndex, 'ingredient_id', String(created.id))
                }
            })
            .catch((err) => setError(err.message))
            .finally(() => setAddingIngredient(false))
    }

    function handleSubmit(event) {
        event.preventDefault()

        if (!name.trim() || !instructions.trim()) {
            setError('Name and instructions are required')
            return
        }

        const payloadItems = []
        for (const row of items) {
            if (!row.ingredient_id && !row.quantity) {
                continue
            }
            const quantity = Number(row.quantity)
            if (!row.ingredient_id || !Number.isFinite(quantity) || quantity <= 0 || quantity > 5000) {
                setError('Each ingredient row needs an ingredient and a quantity between 0 and 5000')
                return
            }
            payloadItems.push({
                ingredient_id: Number(row.ingredient_id),
                quantity,
                unit: row.unit,
            })
        }

        if (payloadItems.length === 0) {
            setError('Add at least one ingredient')
            return
        }

        const payload = {
            name: name.trim(),
            instructions: instructions.trim(),
            glass: glass.trim() || null,
            category: category.trim() || null,
            image_url: imageUrl.trim() || null,
            items: payloadItems,
        }

        setSubmitting(true)
        const request = isEdit ? updateCocktail(id, payload) : createCocktail(payload)
        request
            .then((saved) => navigate(`/cocktails/${saved.id}`))
            .catch((err) => {
                setError(err.message)
                setSubmitting(false)
            })
    }

    if (loading) {
        return <p className="text-muted">Loading...</p>
    }

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h1 className="h3 mb-0">{isEdit ? 'Edit cocktail' : 'Add cocktail'}</h1>
                <Link className="btn btn-outline-secondary btn-sm" to={isEdit ? `/cocktails/${id}` : '/'}>
                    Cancel
                </Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <form onSubmit={handleSubmit}>
                <div className="row g-3 mb-3">
                    <div className="col-md-6">
                        <label className="form-label" htmlFor="name">Name *</label>
                        <input
                            id="name"
                            className="form-control"
                            value={name}
                            maxLength={100}
                            required
                            onChange={(event) => setName(event.target.value)}
                        />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label" htmlFor="category">Category</label>
                        <input
                            id="category"
                            className="form-control"
                            placeholder="e.g. Classic, Sour"
                            value={category}
                            onChange={(event) => setCategory(event.target.value)}
                        />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label" htmlFor="glass">Glass</label>
                        <input
                            id="glass"
                            className="form-control"
                            placeholder="e.g. Rocks, Coupe"
                            value={glass}
                            onChange={(event) => setGlass(event.target.value)}
                        />
                    </div>
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="imageUrl">Image URL</label>
                    <input
                        id="imageUrl"
                        type="url"
                        className="form-control"
                        placeholder="https://..."
                        value={imageUrl}
                        onChange={(event) => setImageUrl(event.target.value)}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="instructions">Instructions *</label>
                    <textarea
                        id="instructions"
                        className="form-control"
                        rows="3"
                        required
                        value={instructions}
                        onChange={(event) => setInstructions(event.target.value)}
                    />
                </div>

                <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="form-label mb-0">Ingredients *</label>
                        <button type="button" className="btn btn-outline-dark btn-sm" onClick={addItemRow}>
                            + Add row
                        </button>
                    </div>

                    {items.map((row, index) => (
                        <div className="row g-2 align-items-center mb-2" key={index}>
                            <div className="col-sm-5">
                                <select
                                    className="form-select"
                                    value={row.ingredient_id}
                                    onChange={(event) => updateItem(index, 'ingredient_id', event.target.value)}
                                >
                                    <option value="">Choose ingredient...</option>
                                    {ingredients.map((ingredient) => (
                                        <option key={ingredient.id} value={ingredient.id}>
                                            {ingredient.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-6 col-sm-3">
                                <input
                                    type="number"
                                    step="any"
                                    min="0.01"
                                    max="5000"
                                    className="form-control"
                                    placeholder="Amount"
                                    value={row.quantity}
                                    onChange={(event) => updateItem(index, 'quantity', event.target.value)}
                                />
                            </div>
                            <div className="col-6 col-sm-2">
                                <select
                                    className="form-select"
                                    value={row.unit}
                                    onChange={(event) => updateItem(index, 'unit', event.target.value)}
                                >
                                    {UNITS.map((unit) => (
                                        <option key={unit} value={unit}>{unit}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-sm-2">
                                <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm w-100"
                                    onClick={() => removeItemRow(index)}
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="border rounded p-3 mb-4 bg-light">
                    <div className="small text-muted mb-2">Ingredient missing from the list? Add one right here:</div>
                    <div className="row g-2 align-items-center">
                        <div className="col-sm-5">
                            <input
                                className="form-control form-control-sm"
                                placeholder="New ingredient name"
                                value={newIngredientName}
                                onChange={(event) => setNewIngredientName(event.target.value)}
                            />
                        </div>
                        <div className="col-6 col-sm-4">
                            <select
                                className="form-select form-select-sm"
                                value={newIngredientKind}
                                onChange={(event) => setNewIngredientKind(event.target.value)}
                            >
                                {INGREDIENT_KINDS.map((kind) => (
                                    <option key={kind} value={kind}>{kind}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-6 col-sm-3">
                            <button
                                type="button"
                                className="btn btn-outline-dark btn-sm w-100"
                                disabled={addingIngredient}
                                onClick={handleAddIngredient}
                            >
                                {addingIngredient ? 'Adding...' : 'Add ingredient'}
                            </button>
                        </div>
                    </div>
                </div>

                <button type="submit" className="btn btn-dark" disabled={submitting}>
                    {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create cocktail'}
                </button>
            </form>
        </>
    )
}

export default CocktailForm