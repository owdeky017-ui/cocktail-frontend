const UNICODE_FRACTIONS = {
    '⅛': ' 0.125 ',
    '¼': ' 0.25 ',
    '⅓': ' 0.333 ',
    '½': ' 0.5 ',
    '⅔': ' 0.667 ',
    '¾': ' 0.75 ',
}

const UNIT_MAP = {
    ml: 'ml',
    milliliter: 'ml',
    milliliters: 'ml',
    millilitre: 'ml',
    millilitres: 'ml',
    cl: 'cl',
    oz: 'oz',
    ounce: 'oz',
    ounces: 'oz',
    tsp: 'tsp',
    teaspoon: 'tsp',
    teaspoons: 'tsp',
    tbsp: 'tbsp',
    tablespoon: 'tbsp',
    tablespoons: 'tbsp',
    dash: 'dash',
    dashes: 'dash',
    piece: 'piece',
    pieces: 'piece',
    slice: 'piece',
    slices: 'piece',
    wedge: 'piece',
    wedges: 'piece',
    leaf: 'piece',
    leaves: 'piece',
    sprig: 'piece',
    sprigs: 'piece',
    twist: 'piece',
    part: 'oz',
    parts: 'oz',
}

export function guessIngredientKind(name = '') {
    const lower = name.toLowerCase()
    if (/(vermouth|liqueur|triple sec|cointreau|campari|aperol|kahlua|amaro|chartreuse|curacao|curaçao|midori|baileys|schnapps)/.test(lower)) {
        return 'liqueur'
    }
    if (/(ginger beer|ginger ale|soda|tonic|champagne|prosecco|coca-cola|cola|coconut milk|cream|milk|water|lemonade|coffee|espresso)/.test(lower)) {
        return 'mixer'
    }
    if (/\b(gin|vodka|rum|tequila|mezcal|whiskey|whisky|bourbon|rye|brandy|cognac|scotch)\b/.test(lower)) {
        return 'base'
    }
    if (/bitter/.test(lower)) {
        return 'bitter'
    }
    if (/(juice|lemon|lime|grapefruit|pineapple|cranberry|orange|tomato)/.test(lower) && !/(twist|wedge|slice|peel)/.test(lower)) {
        return 'juice'
    }
    if (/(syrup|sugar|honey|agave|grenadine)/.test(lower)) {
        return 'syrup'
    }
    if (/(mint|cherry|olive|twist|wedge|slice|peel|salt|rim|egg|rosemary|cinnamon|celery|ice)/.test(lower)) {
        return 'garnish'
    }
    return 'other'
}

function parseQuantity(raw) {
    let text = raw.trim()
    for (const [char, val] of Object.entries(UNICODE_FRACTIONS)) {
        text = text.replaceAll(char, val)
    }
    const tokens = text.split(/\s+/).filter(Boolean)
    let total = 0
    for (const token of tokens) {
        if (token.includes('/')) {
            const [num, den] = token.split('/').map(Number)
            if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
                total += num / den
            }
        } else {
            const val = Number(token)
            if (Number.isFinite(val)) {
                total += val
            }
        }
    }
    return total > 0 ? Math.round(total * 100) / 100 : null
}

function parseIngredientLine(line) {
    const cleaned = line.replace(/^[-•*·\d.)]+\s*/, (match) => {
        // Keep leading numbers if they look like a quantity (e.g. "2 oz Gin")
        return /^\d/.test(match) ? match : ''
    }).trim()

    const match = cleaned.match(/^((?:\d+(?:\.\d+)?|[⅛¼⅓½⅔¾]|\d+\/\d+)(?:\s+(?:\d+\/\d+|[⅛¼⅓½⅔¾]))?)\s*([a-zA-Z]+)?\s+(.+)$/)
    if (!match) return null

    const quantity = parseQuantity(match[1])
    if (!quantity) return null

    const rawUnit = (match[2] || '').toLowerCase()
    const mappedUnit = UNIT_MAP[rawUnit]
    let unit = 'piece'
    let name = match[3].trim()
    let finalQty = quantity

    if (mappedUnit === 'cl') {
        unit = 'ml'
        finalQty = Math.round(quantity * 10 * 100) / 100
    } else if (mappedUnit) {
        unit = mappedUnit
    } else if (rawUnit) {
        // e.g. "6 Mint leaves" -> rawUnit was "mint", part of ingredient name
        name = `${match[2]} ${match[3]}`.trim()
    }

    name = name.replace(/^(of|fresh|chilled)\s+/i, '').replace(/,.*$/, '').trim()
    if (!name || name.length > 80) return null

    return {
        name,
        quantity: finalQty,
        unit,
        kind: guessIngredientKind(name),
    }
}

function inferGlass(fullText, items) {
    const lower = fullText.toLowerCase()
    if (/martini/.test(lower)) return 'Martini'
    if (/coupe|nick & nora|cocktail glass/.test(lower)) return 'Coupe'
    if (/highball|collins|tall|mule|spritz|wine/.test(lower)) return 'Highball'
    if (/rocks|old fashioned|lowball|tumbler/.test(lower)) return 'Rocks'
    if (items.some((i) => /(soda|tonic|ginger beer|prosecco)/i.test(i.name))) return 'Highball'
    return 'Rocks'
}

function inferCategory(fullText, items) {
    const lower = fullText.toLowerCase()
    if (/sour|lemon|lime/.test(lower) && items.some((i) => i.kind === 'juice')) return 'Sour'
    if (/soda|tonic|mint|spritz|mojito/.test(lower)) return 'Refreshing'
    if (/vermouth|bitter|old fashioned|negroni|manhattan|martini/.test(lower)) return 'Classic'
    return 'Signature'
}

export function parseRecipeText(rawText) {
    const lines = rawText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)

    let name = ''
    let glass = ''
    let category = ''
    const items = []
    const instructionLines = []

    for (const line of lines) {
        if (/^(name|title|drink)\s*[:：]/i.test(line)) {
            name = line.replace(/^(name|title|drink)\s*[:：]\s*/i, '').trim()
            continue
        }
        if (/^glass\s*[:：]/i.test(line)) {
            glass = line.replace(/^glass\s*[:：]\s*/i, '').trim()
            continue
        }
        if (/^category\s*[:：]/i.test(line)) {
            category = line.replace(/^category\s*[:：]\s*/i, '').trim()
            continue
        }
        if (/^(instructions|method|directions|steps)\s*[:：]/i.test(line)) {
            const rest = line.replace(/^(instructions|method|directions|steps)\s*[:：]\s*/i, '').trim()
            if (rest) instructionLines.push(rest)
            continue
        }
        if (/^ingredients?\s*[:：]?$/i.test(line)) {
            continue
        }

        const parsedItem = parseIngredientLine(line)
        if (parsedItem) {
            items.push(parsedItem)
            continue
        }

        if (!name && items.length === 0 && line.length <= 50 && !/[.!?]$/.test(line)) {
            name = line
        } else {
            instructionLines.push(line)
        }
    }

    const fullText = rawText
    return {
        name,
        glass: glass || inferGlass(fullText, items),
        category: category || inferCategory(fullText, items),
        instructions: instructionLines.join(' '),
        items,
    }
}