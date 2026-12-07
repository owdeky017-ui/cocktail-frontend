const DRINK_COLOR_MAP = {
    negroni: '#B3202A',
    'aperol spritz': '#F26B1D',
    'gin sour': '#E6C24C',
    'gin tonic': '#88C9C3',
    'vodka soda': '#9BC3DC',
    mojito: '#4FA872',
    margarita: '#92C94E',
    'old fashioned': '#C96A24',
    daiquiri: '#E5D97E',
    'whiskey sour': '#D68E28',
    manhattan: '#8E1F28',
    'dry martini': '#BBD5DF',
    'moscow mule': '#D5A246',
    'espresso martini': '#6E4327',
    cosmopolitan: '#D63B6C',
    paloma: '#EA7A7A',
    'blue lagoon': '#1FA2D6',
    'bloody mary': '#C92C25',
    'pina colada': '#EBDCA8',
    'mai tai': '#D97B29',
    'sex on the beach': '#E66345',
    'tequila sunrise': '#EB6A34',
    'cuba libre': '#7A3E24',
    'dark and stormy': '#9E5A28',
    'white russian': '#C9B398',
    sidecar: '#D48A30',
    'french 75': '#E5CF7B',
    'long island tea': '#A6612C',
}

const CATEGORY_FALLBACK = {
    classic: '#C96A24',
    sour: '#E6C24C',
    refreshing: '#4FA872',
    creamy: '#C9B398',
    signature: '#C92C25',
}

export function getDrinkColor(cocktail) {
    if (!cocktail) return '#C9A24B'
    const nameKey = (cocktail.name || '').trim().toLowerCase()
    if (DRINK_COLOR_MAP[nameKey]) {
        return DRINK_COLOR_MAP[nameKey]
    }
    const catKey = (cocktail.category || '').trim().toLowerCase()
    if (CATEGORY_FALLBACK[catKey]) {
        return CATEGORY_FALLBACK[catKey]
    }
    return '#C9A24B'
}

export function setAmbientDrinkColor(hex) {
    if (hex) {
        document.documentElement.style.setProperty('--drink-color', hex)
    }
}

export function getIngredientVisual(name = '', kind = 'other') {
    const lower = name.trim().toLowerCase()
    if (lower.includes('tomato')) return { rgb: [206, 46, 36], fizzy: false, clear: false }
    if (lower.includes('tabasco') || lower.includes('worcestershire')) return { rgb: [164, 38, 28], fizzy: false, clear: false }
    if (lower.includes('campari')) return { rgb: [195, 28, 42], fizzy: false, clear: false }
    if (lower.includes('aperol')) return { rgb: [242, 107, 29], fizzy: false, clear: false }
    if (lower.includes('dry vermouth')) return { rgb: [224, 218, 174], fizzy: false, clear: true }
    if (lower.includes('vermouth')) return { rgb: [122, 24, 34], fizzy: false, clear: false }
    if (lower.includes('cranberry') || lower.includes('grenadine') || lower.includes('cherry')) {
        return { rgb: [210, 38, 72], fizzy: false, clear: false }
    }
    if (lower.includes('blue') || lower.includes('curacao')) return { rgb: [25, 168, 224], fizzy: false, clear: false }
    if (lower.includes('coca-cola') || lower.includes('cola')) return { rgb: [72, 34, 20], fizzy: true, clear: false }
    if (lower.includes('espresso') || lower.includes('coffee') || lower.includes('kahlua')) {
        return { rgb: [86, 48, 28], fizzy: false, clear: false }
    }
    if (lower.includes('coconut') || lower.includes('cream') || lower.includes('milk') || lower.includes('egg')) {
        return { rgb: [244, 238, 224], fizzy: false, clear: false }
    }
    if (lower.includes('ginger beer') || lower.includes('ginger ale')) {
        return { rgb: [226, 194, 122], fizzy: true, clear: false }
    }
    if (lower.includes('champagne') || lower.includes('prosecco')) {
        return { rgb: [242, 226, 162], fizzy: true, clear: true }
    }
    if (lower.includes('pineapple')) return { rgb: [244, 206, 72], fizzy: false, clear: false }
    if (lower.includes('lemon')) return { rgb: [238, 212, 82], fizzy: false, clear: false }
    if (lower.includes('lime') || lower.includes('mint') || lower.includes('olive') || lower.includes('celery')) {
        return { rgb: [108, 186, 98], fizzy: false, clear: false }
    }
    if (lower.includes('orange') || lower.includes('grapefruit') || lower.includes('peach')) {
        return { rgb: [238, 134, 64], fizzy: false, clear: false }
    }
    if (lower.includes('white rum') || lower.includes('light rum') || lower.includes('silver rum')) {
        return { rgb: [224, 234, 238], fizzy: false, clear: true }
    }
    if (
        lower.includes('cognac') ||
        lower.includes('brandy') ||
        lower.includes('whiskey') ||
        lower.includes('whisky') ||
        lower.includes('bourbon') ||
        lower.includes('rye') ||
        lower.includes('rum')
    ) {
        return { rgb: [194, 106, 38], fizzy: false, clear: false }
    }
    if (lower.includes('soda') || lower.includes('tonic') || lower.includes('water') || lower.includes('sprite') || lower.includes('7-up')) {
        return { rgb: [226, 238, 244], fizzy: true, clear: true }
    }
    if (lower.includes('syrup')) return { rgb: [226, 196, 124], fizzy: false, clear: false }
    if (lower.includes('salt') || lower.includes('sugar')) return { rgb: [242, 238, 230], fizzy: false, clear: false }
    if (/\bgin\b/.test(lower) || lower.includes('vodka') || lower.includes('tequila') || lower.includes('triple sec') || lower.includes('cointreau')) {
        return { rgb: [216, 232, 238], fizzy: false, clear: true }
    }
    if (kind === 'syrup') return { rgb: [224, 184, 96], fizzy: false, clear: false }
    if (kind === 'bitter') return { rgb: [138, 42, 28], fizzy: false, clear: false }
    if (kind === 'juice') return { rgb: [232, 198, 78], fizzy: false, clear: false }
    if (kind === 'liqueur') return { rgb: [204, 92, 58], fizzy: false, clear: false }
    if (kind === 'mixer') return { rgb: [220, 232, 238], fizzy: true, clear: true }
    if (kind === 'garnish') return { rgb: [118, 182, 104], fizzy: false, clear: false }
    return { rgb: [201, 162, 75], fizzy: false, clear: false }
}