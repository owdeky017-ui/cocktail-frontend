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
}

const CATEGORY_FALLBACK = {
    classic: '#C96A24',
    sour: '#E6C24C',
    cocktail: '#D63B6C',
    'ordinary drink': '#B3202A',
    refreshing: '#4FA872',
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
    const lower = name.toLowerCase()
    if (lower.includes('campari')) return { rgb: [195, 28, 42], fizzy: false, clear: false }
    if (lower.includes('aperol')) return { rgb: [242, 107, 29], fizzy: false, clear: false }
    if (lower.includes('vermouth')) return { rgb: [122, 24, 34], fizzy: false, clear: false }
    if (lower.includes('cranberry') || lower.includes('grenadine')) return { rgb: [212, 46, 86], fizzy: false, clear: false }
    if (lower.includes('blue') || lower.includes('curacao')) return { rgb: [25, 168, 224], fizzy: false, clear: false }
    if (lower.includes('espresso') || lower.includes('coffee') || lower.includes('kahlua')) return { rgb: [98, 56, 34], fizzy: false, clear: false }
    if (lower.includes('lemon')) return { rgb: [238, 210, 82], fizzy: false, clear: false }
    if (lower.includes('lime') || lower.includes('mint')) return { rgb: [110, 190, 105], fizzy: false, clear: false }
    if (lower.includes('orange') || lower.includes('grapefruit')) return { rgb: [238, 134, 64], fizzy: false, clear: false }
    if (lower.includes('whiskey') || lower.includes('whisky') || lower.includes('bourbon') || lower.includes('rye') || lower.includes('rum')) {
        return { rgb: [198, 114, 42], fizzy: false, clear: false }
    }
    if (lower.includes('soda') || lower.includes('tonic') || lower.includes('prosecco') || lower.includes('ginger beer') || lower.includes('champagne')) {
        return { rgb: [234, 242, 246], fizzy: true, clear: true }
    }
    if (lower.includes('gin') || lower.includes('vodka') || lower.includes('tequila')) {
        return { rgb: [214, 232, 238], fizzy: false, clear: true }
    }
    if (kind === 'syrup') return { rgb: [224, 184, 96], fizzy: false, clear: false }
    if (kind === 'bitter') return { rgb: [130, 40, 28], fizzy: false, clear: false }
    if (kind === 'juice') return { rgb: [232, 198, 78], fizzy: false, clear: false }
    if (kind === 'liqueur') return { rgb: [204, 92, 58], fizzy: false, clear: false }
    return { rgb: [201, 162, 75], fizzy: false, clear: false }
}