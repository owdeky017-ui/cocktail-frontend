import { useEffect, useId, useRef, useState } from 'react'
import { getIngredientVisual, setAmbientDrinkColor } from '../drinkColors'

const UNIT_ML_ESTIMATE = {
    ml: 1,
    oz: 29.57,
    tbsp: 14.79,
    tsp: 4.93,
    dash: 1,
    pinch: 0,
    piece: 0,
}

const GLASS_BOUNDS = {
    rocks: { top: 72, bottom: 234, capacity: 270, label: 'Rocks Glass' },
    coupe: { top: 78, bottom: 155, capacity: 160, label: 'Coupe Glass' },
    highball: { top: 44, bottom: 248, capacity: 320, label: 'Highball Glass' },
    martini: { top: 72, bottom: 162, capacity: 150, label: 'Cocktail Glass' },
}

const LIQUID_KINDS = new Set(['base', 'liqueur', 'sparkling', 'juice', 'syrup', 'mixer', 'dairy'])

function resolveGlassType(glassName = '') {
    const lower = (glassName || '').toLowerCase()
    if (lower.includes('martini') || lower.includes('cocktail')) return 'martini'
    if (lower.includes('coupe')) return 'coupe'
    if (
        lower.includes('highball') ||
        lower.includes('collins') ||
        lower.includes('wine') ||
        lower.includes('flute') ||
        lower.includes('mug') ||
        lower.includes('tall')
    ) {
        return 'highball'
    }
    return 'rocks'
}

function resolveVesselType(kind = 'other', name = '') {
    const lower = name.toLowerCase()
    if (lower.includes('tabasco') || lower.includes('worcestershire') || kind === 'bitter') {
        return 'dasher'
    }
    if (lower.includes('egg') || kind === 'juice') {
        return 'jigger'
    }
    if (kind === 'garnish' || kind === 'seasoning' || lower.includes('ice')) {
        return 'garnish'
    }
    return 'bottle'
}

function resolveGarnishShape(name = '') {
    const lower = name.toLowerCase()
    if (lower.includes('mint')) return 'mint'
    if (lower.includes('cherry')) return 'cherry'
    if (lower.includes('olive')) return 'olive'
    if (lower.includes('ice')) return 'ice'
    if (lower.includes('celery')) return 'celery'
    if (
        lower.includes('salt') ||
        lower.includes('sugar') ||
        lower.includes('pepper') ||
        lower.includes('nutmeg') ||
        lower.includes('cinnamon')
    ) {
        return 'sprinkle'
    }
    if (lower.includes('orange')) return 'orange'
    if (lower.includes('lemon')) return 'lemon'
    if (lower.includes('lime')) return 'lime'
    return 'twist'
}

function rgbToHex([r, g, b]) {
    return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function estimateLiquidMl(item) {
    const lower = (item.name || '').toLowerCase()
    if (lower.includes('ice') || item.kind === 'garnish' || item.unit === 'pinch') {
        return 0
    }
    if (item.kind === 'seasoning' && item.unit !== 'dash' && item.unit !== 'ml' && item.unit !== 'tsp') {
        return 0
    }
    if (item.unit === 'piece') {
        return LIQUID_KINDS.has(item.kind) ? Number(item.quantity) * 35 : 0
    }
    return Number(item.quantity) * (UNIT_ML_ESTIMATE[item.unit] ?? 0)
}

function CocktailGlass({
    items = [],
    glass = '',
    title = 'Live Pour Preview',
    fallbackColor = '#C9A24B',
    syncAmbient = true,
    autoSequence = false,
    showItemTags = true,
    withIce = false,
}) {
    const uid = useId().replace(/:/g, '')
    const glassType = resolveGlassType(glass)
    const bounds = GLASS_BOUNDS[glassType]

    const allParsed = items
        .filter((item) => item && item.name && Number(item.quantity) > 0)
        .map((item) => {
            const ml = estimateLiquidMl(item)
            const visual = getIngredientVisual(item.name, item.kind)
            return { ...item, ml, hex: rgbToHex(visual.rgb), ...visual }
        })

    const [stepCount, setStepCount] = useState(null)
    const seqTimersRef = useRef([])
    const fullSignature = allParsed.map((i) => `${i.name}:${i.quantity}:${i.unit}:${i.kind}`).join('|')

    const parsed = stepCount === null ? allParsed : allParsed.slice(0, stepCount)

    const totalMl = Math.round(parsed.reduce((sum, i) => sum + i.ml, 0))
    const isOverflow = totalMl > bounds.capacity
    const overflowMl = Math.max(0, totalMl - bounds.capacity)
    const hasFizz = parsed.some((i) => i.fizzy)
    const hasSolidExtras = withIce || parsed.some((i) => i.ml === 0)

    let blendedColor = fallbackColor
    const liquidItems = parsed.filter((i) => i.ml > 0)
    if (liquidItems.length > 0) {
        let weightSum = 0
        let r = 0
        let g = 0
        let b = 0
        for (const item of liquidItems) {
            const weight = item.ml * (item.clear ? 0.42 : 1)
            r += item.rgb[0] * weight
            g += item.rgb[1] * weight
            b += item.rgb[2] * weight
            weightSum += weight
        }
        if (weightSum > 0) {
            blendedColor = rgbToHex([r / weightSum, g / weightSum, b / weightSum])
        }
    }

    const ratio =
        totalMl === 0
            ? 0
            : isOverflow
                ? 0.99
                : Math.min(Math.max(totalMl / bounds.capacity, 0.16), 0.94)
    const targetY = bounds.bottom - ratio * (bounds.bottom - bounds.top)

    const liquidRef = useRef(null)
    const streamRef = useRef(null)
    const bottleRef = useRef(null)
    const dasherRef = useRef(null)
    const jiggerRef = useRef(null)
    const garnishRef = useRef(null)
    const vesselLiquidRef = useRef(null)
    const jiggerLiquidRef = useRef(null)
    const dasherLiquidRef = useRef(null)
    const pourCaptionRef = useRef(null)

    const springRef = useRef({ y: bounds.bottom, vy: 0, tilt: 0, vtilt: 0 })
    const prevTotalsRef = useRef({})
    const activeSignature = parsed.map((i) => `${i.name}:${i.quantity}:${i.unit}:${i.kind}`).join('|')

    function clearSeqTimers() {
        seqTimersRef.current.forEach((t) => clearTimeout(t))
        seqTimersRef.current = []
    }

    function playPourSequence(count) {
        clearSeqTimers()
        prevTotalsRef.current = {}
        springRef.current = { y: bounds.bottom, vy: 0, tilt: 0, vtilt: 0 }
        setStepCount(0)

        for (let i = 1; i <= count; i += 1) {
            const timer = setTimeout(() => {
                setStepCount(i)
            }, i * 760 - 520)
            seqTimersRef.current.push(timer)
        }
        const finishTimer = setTimeout(() => {
            setStepCount(null)
        }, count * 760 + 350)
        seqTimersRef.current.push(finishTimer)
    }

    useEffect(() => {
        if (!autoSequence || allParsed.length === 0) return undefined
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (reduced) return undefined

        const startTimer = setTimeout(() => {
            playPourSequence(allParsed.length)
        }, 120)

        return () => {
            clearTimeout(startTimer)
            clearSeqTimers()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoSequence, fullSignature, glassType])

    useEffect(() => {
        if (syncAmbient && liquidItems.length > 0) {
            setAmbientDrinkColor(blendedColor)
        }
    }, [blendedColor, liquidItems.length, syncAmbient])

    useEffect(() => {
        const node = liquidRef.current
        if (!node) return

        const nextTotals = {}
        let pouredItem = null
        for (const item of parsed) {
            const key = item.name
            nextTotals[key] = (nextTotals[key] || 0) + Number(item.quantity)
            const prev = prevTotalsRef.current[key] || 0
            if (nextTotals[key] > prev) {
                pouredItem = item
            }
        }
        prevTotalsRef.current = nextTotals

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const state = springRef.current

        const vessels = {
            bottle: bottleRef.current,
            dasher: dasherRef.current,
            jigger: jiggerRef.current,
            garnish: garnishRef.current,
        }
        Object.values(vessels).forEach((el) => el?.classList.remove('pouring'))

        let pourTimer = null
        if (!reduced && pouredItem) {
            const vesselType = resolveVesselType(pouredItem.kind, pouredItem.name)
            const activeVessel = vessels[vesselType]
            if (pouredItem.ml > 0) {
                state.vtilt += (totalMl % 2 === 0 ? 1 : -1) * 2.5
            }

            vesselLiquidRef.current?.setAttribute('fill', pouredItem.hex)
            jiggerLiquidRef.current?.setAttribute('fill', pouredItem.hex)
            dasherLiquidRef.current?.setAttribute('fill', pouredItem.hex)

            if (vesselType === 'garnish' && garnishRef.current) {
                const shape = resolveGarnishShape(pouredItem.name)
                const groups = garnishRef.current.querySelectorAll('[data-garnish-shape]')
                groups.forEach((group) => {
                    const match = group.getAttribute('data-garnish-shape') === shape
                    group.style.display = match ? 'inline' : 'none'
                })
                const twistPath = garnishRef.current.querySelector('[data-twist-fill]')
                if (twistPath) {
                    twistPath.setAttribute('stroke', pouredItem.hex)
                }
            }

            activeVessel?.classList.add('pouring')

            if (pourCaptionRef.current) {
                pourCaptionRef.current.textContent =
                    vesselType === 'garnish' ? `Adding ${pouredItem.name}` : `Pouring ${pouredItem.name}...`
                pourCaptionRef.current.style.opacity = '1'
            }

            if (vesselType !== 'garnish' && streamRef.current) {
                const landY = Math.max(76, targetY + 28)
                streamRef.current.setAttribute('d', `M 131 32 Q 121 52 120 ${landY}`)
                streamRef.current.setAttribute('stroke', pouredItem.hex)
                streamRef.current.classList.add('pouring')
            }

            pourTimer = setTimeout(() => {
                activeVessel?.classList.remove('pouring')
                streamRef.current?.classList.remove('pouring')
                if (pourCaptionRef.current) {
                    pourCaptionRef.current.style.opacity = '0'
                }
            }, 640)
        }

        if (reduced) {
            state.y = targetY
            state.vy = 0
            state.tilt = 0
            state.vtilt = 0
            node.style.transform = `translateY(${targetY}px)`
            return () => clearTimeout(pourTimer)
        }

        let rafId = null
        function step() {
            const k = 0.085
            const d = 0.78
            state.vy = (state.vy + (targetY - state.y) * k) * d
            state.y += state.vy

            state.vtilt = (state.vtilt + (0 - state.tilt) * 0.1) * 0.82
            state.tilt += state.vtilt

            node.style.transform = `translateY(${state.y.toFixed(2)}px) rotate(${state.tilt.toFixed(2)}deg)`
            node.style.transformOrigin = '120px 10px'

            if (
                Math.abs(targetY - state.y) > 0.15 ||
                Math.abs(state.vy) > 0.15 ||
                Math.abs(state.tilt) > 0.08
            ) {
                rafId = requestAnimationFrame(step)
            } else {
                state.y = targetY
                state.tilt = 0
                node.style.transform = `translateY(${targetY}px)`
            }
        }

        rafId = requestAnimationFrame(step)
        return () => {
            if (rafId) cancelAnimationFrame(rafId)
            if (pourTimer) clearTimeout(pourTimer)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [targetY, glassType, totalMl, activeSignature])

    const clipId = `clip-${glassType}-${uid}`
    const shineId = `shine-${uid}`
    const rimStroke = isOverflow ? 'rgba(244, 138, 138, 0.88)' : 'rgba(232,220,196,0.65)'
    const floorIceY = glassType === 'coupe' || glassType === 'martini' ? bounds.bottom - 28 : bounds.bottom - 30
    const iceY = totalMl === 0 ? floorIceY : Math.min(floorIceY, Math.max(bounds.top + 16, Math.round(targetY + 8)))

    return (
        <div
            className="surface-panel p-3 text-center position-relative overflow-hidden"
            style={isOverflow ? { borderColor: 'rgba(244, 138, 138, 0.55)' } : undefined}
        >
            <div
                className="glass-stage-glow"
                style={{
                    background: `radial-gradient(circle, color-mix(in srgb, ${blendedColor} 55%, transparent), transparent 68%)`,
                }}
            />

            <div className="position-relative" style={{ zIndex: 1 }}>
                <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                    <span className="small text-muted text-truncate">{title}</span>
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <span
                            className="small"
                            style={{
                                color: isOverflow ? '#f48a8a' : 'var(--accent)',
                                fontFamily: 'Consolas, monospace',
                                fontWeight: isOverflow ? 600 : 400,
                            }}
                        >
                            {totalMl} / {bounds.capacity} ml · {bounds.label}
                        </span>
                        {allParsed.length > 0 && (
                            <button
                                type="button"
                                className="btn btn-outline-secondary py-0 px-2"
                                style={{ fontSize: '0.68rem' }}
                                onClick={() => playPourSequence(allParsed.length)}
                            >
                                ▶ Pour
                            </button>
                        )}
                    </div>
                </div>

                <div
                    ref={pourCaptionRef}
                    className="small mb-1"
                    style={{
                        height: '18px',
                        color: 'var(--accent)',
                        opacity: 0,
                        transition: 'opacity 0.22s ease',
                        fontSize: '0.76rem',
                    }}
                />

                <svg
                    viewBox="0 0 240 292"
                    style={{ width: '100%', maxWidth: '225px', height: '262px', overflow: 'visible' }}
                    aria-label="Cocktail glass preview"
                >
                    <defs>
                        <clipPath id={clipId}>
                            {glassType === 'rocks' && (
                                <path d="M58 68 L182 68 L172 222 Q170 236 156 236 L84 236 Q70 236 68 222 Z" />
                            )}
                            {glassType === 'coupe' && (
                                <path d="M36 74 L204 74 Q202 152 120 156 Q38 152 36 74 Z" />
                            )}
                            {glassType === 'highball' && (
                                <path d="M74 36 L166 36 L158 242 Q156 252 146 252 L94 252 Q84 252 82 242 Z" />
                            )}
                            {glassType === 'martini' && (
                                <path d="M32 68 L208 68 L120 164 Z" />
                            )}
                        </clipPath>

                        <linearGradient id={shineId} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                            <stop offset="22%" stopColor="rgba(255,255,255,0.03)" />
                            <stop offset="82%" stopColor="rgba(255,255,255,0.02)" />
                            <stop offset="100%" stopColor="rgba(255,255,255,0.16)" />
                        </linearGradient>
                    </defs>

                    {/* 1. Spirits / Liqueur / Syrup / Mixer / Sparkling Bottle */}
                    <g ref={bottleRef} className="pour-vessel">
                        <path
                            d="M154 20 L162 20 L163 34 L174 44 L174 88 Q174 93 169 93 L147 93 Q142 93 142 88 L142 44 L153 34 Z"
                            fill="rgba(232,220,196,0.16)"
                            stroke="rgba(232,220,196,0.88)"
                            strokeWidth="2"
                        />
                        <rect ref={vesselLiquidRef} x="144" y="48" width="28" height="42" rx="3" fill={blendedColor} opacity="0.9" />
                        <rect x="146" y="57" width="24" height="14" rx="2" fill="rgba(12,11,14,0.78)" stroke="#C9A24B" strokeWidth="1" />
                        <rect x="153" y="14" width="10" height="6" rx="1" fill="#C9A24B" />
                    </g>

                    {/* 2. Bitters / Hot Sauce Dasher Bottle */}
                    <g ref={dasherRef} className="pour-vessel">
                        <path
                            d="M156 26 L160 26 L161 39 L169 47 L169 78 Q169 83 164 83 L152 83 Q147 83 147 78 L147 47 L155 39 Z"
                            fill="rgba(232,220,196,0.16)"
                            stroke="rgba(232,220,196,0.88)"
                            strokeWidth="2"
                        />
                        <rect ref={dasherLiquidRef} x="149" y="50" width="18" height="30" rx="2" fill={blendedColor} opacity="0.92" />
                        <rect x="156" y="17" width="4" height="9" rx="1" fill="#C9A24B" />
                    </g>

                    {/* 3. Bar Jigger (Juices / Egg White) */}
                    <g ref={jiggerRef} className="pour-vessel">
                        <path
                            d="M144 30 L172 30 L164 58 L152 58 Z M152 58 L164 58 L169 80 L147 80 Z"
                            fill="rgba(232,220,196,0.16)"
                            stroke="rgba(232,220,196,0.88)"
                            strokeWidth="2"
                            strokeLinejoin="round"
                        />
                        <path ref={jiggerLiquidRef} d="M147 36 L169 36 L164 56 L152 56 Z" fill={blendedColor} opacity="0.9" />
                    </g>

                    {/* 4. Dynamic Garnish / Seasoning Drop */}
                    <g ref={garnishRef} className="pour-garnish">
                        <g data-garnish-shape="lime">
                            <path d="M108 58 A14 14 0 0 1 132 58 Z" fill="#6BBF59" stroke="#E8DCC4" strokeWidth="1.5" />
                            <path d="M111 58 A11 11 0 0 1 129 58 Z" fill="#D5F09D" opacity="0.78" />
                        </g>
                        <g data-garnish-shape="lemon" style={{ display: 'none' }}>
                            <path d="M108 58 A14 14 0 0 1 132 58 Z" fill="#E8C63A" stroke="#FFF4C2" strokeWidth="1.5" />
                            <path d="M111 58 A11 11 0 0 1 129 58 Z" fill="#FFF099" opacity="0.82" />
                        </g>
                        <g data-garnish-shape="orange" style={{ display: 'none' }}>
                            <path d="M108 58 A14 14 0 0 1 132 58 Z" fill="#E87A24" stroke="#FFE0B5" strokeWidth="1.5" />
                            <path d="M111 58 A11 11 0 0 1 129 58 Z" fill="#FFB866" opacity="0.82" />
                        </g>
                        <g data-garnish-shape="mint" style={{ display: 'none' }}>
                            <path d="M120 62 Q108 54 112 44 Q122 48 120 62 Z" fill="#4BA864" stroke="#9EE0AE" strokeWidth="1.2" />
                            <path d="M120 62 Q132 52 128 42 Q118 48 120 62 Z" fill="#5FC279" stroke="#9EE0AE" strokeWidth="1.2" />
                            <line x1="120" y1="62" x2="120" y2="69" stroke="#4BA864" strokeWidth="1.8" />
                        </g>
                        <g data-garnish-shape="cherry" style={{ display: 'none' }}>
                            <path d="M120 49 Q124 37 132 34" fill="none" stroke="#8C6B48" strokeWidth="1.6" strokeLinecap="round" />
                            <circle cx="120" cy="56" r="7.5" fill="#B81D38" stroke="#F08A9D" strokeWidth="1.1" />
                            <circle cx="117.5" cy="53.5" r="2" fill="rgba(255,255,255,0.55)" />
                        </g>
                        <g data-garnish-shape="olive" style={{ display: 'none' }}>
                            <line x1="106" y1="64" x2="134" y2="44" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" />
                            <ellipse cx="120" cy="54" rx="8.5" ry="6.5" transform="rotate(-25 120 54)" fill="#7E9B47" stroke="#CBD99B" strokeWidth="1.1" />
                            <circle cx="123" cy="52" r="2.2" fill="#D93B3B" />
                        </g>
                        <g data-garnish-shape="ice" style={{ display: 'none' }}>
                            <rect x="111" y="45" width="18" height="18" rx="3" transform="rotate(14 120 54)" fill="rgba(218,238,248,0.45)" stroke="rgba(240,248,255,0.88)" strokeWidth="1.5" />
                            <line x1="115" y1="49" x2="123" y2="49" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
                        </g>
                        <g data-garnish-shape="celery" style={{ display: 'none' }}>
                            <path d="M118 38 L124 38 L121 68 L116 68 Z" fill="#7AC75B" stroke="#C4EBAC" strokeWidth="1.1" />
                            <circle cx="118" cy="37" r="3.5" fill="#5FA847" />
                            <circle cx="123" cy="36" r="3.5" fill="#6BBF59" />
                        </g>
                        <g data-garnish-shape="sprinkle" style={{ display: 'none' }}>
                            <circle cx="112" cy="48" r="2.1" fill="#F2EEE6" />
                            <circle cx="120" cy="44" r="1.8" fill="#F2EEE6" />
                            <circle cx="127" cy="49" r="2.2" fill="#F2EEE6" />
                            <circle cx="116" cy="56" r="1.9" fill="#E8DCC4" />
                            <circle cx="124" cy="58" r="2" fill="#F2EEE6" />
                            <circle cx="120" cy="63" r="1.6" fill="#E8DCC4" />
                        </g>
                        <g data-garnish-shape="twist" style={{ display: 'none' }}>
                            <path
                                data-twist-fill="true"
                                d="M110 58 C112 44, 124 44, 120 55 C116 64, 128 64, 130 50"
                                fill="none"
                                stroke="#E8C63A"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                            />
                        </g>
                    </g>

                    {/* Curved pouring stream */}
                    <path
                        ref={streamRef}
                        className="glass-pour-stream"
                        d="M 131 32 Q 121 52 120 180"
                        fill="none"
                        stroke={blendedColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                    />

                    {/* Glass, Liquid & Optional Ice Cubes */}
                    <g transform="translate(0, 24)">
                        <g clipPath={`url(#${clipId})`}>
                            <g ref={liquidRef} style={{ transform: `translateY(${bounds.bottom}px)` }}>
                                <path
                                    className="glass-wave-path glass-liquid-fill"
                                    d="M0 10 Q30 0 60 10 T120 10 T180 10 T240 10 T300 10 T360 10 L360 280 L0 280 Z"
                                    fill={blendedColor}
                                />
                                <path
                                    className="glass-wave-path"
                                    d="M0 10 Q30 0 60 10 T120 10 T180 10 T240 10 T300 10 T360 10 L360 18 L0 18 Z"
                                    fill="rgba(255,255,255,0.2)"
                                />
                                {hasFizz && totalMl > 0 && (
                                    <g>
                                        <circle className="glass-bubble" cx="96" cy="110" r="2.4" fill="rgba(255,255,255,0.65)" />
                                        <circle className="glass-bubble" cx="122" cy="135" r="2" fill="rgba(255,255,255,0.55)" style={{ animationDelay: '0.5s' }} />
                                        <circle className="glass-bubble" cx="144" cy="120" r="2.8" fill="rgba(255,255,255,0.6)" style={{ animationDelay: '1.1s' }} />
                                    </g>
                                )}
                            </g>

                            {withIce && (
                                <g opacity="0.88">
                                    <rect
                                        x="88"
                                        y={iceY}
                                        width="26"
                                        height="26"
                                        rx="4"
                                        transform={`rotate(-12 101 ${iceY + 13})`}
                                        fill="rgba(230, 244, 255, 0.28)"
                                        stroke="rgba(240, 248, 255, 0.65)"
                                        strokeWidth="1.4"
                                    />
                                    <rect
                                        x="122"
                                        y={iceY - 10}
                                        width="24"
                                        height="24"
                                        rx="4"
                                        transform={`rotate(16 134 ${iceY + 2})`}
                                        fill="rgba(230, 244, 255, 0.24)"
                                        stroke="rgba(240, 248, 255, 0.6)"
                                        strokeWidth="1.4"
                                    />
                                </g>
                            )}
                        </g>

                        {glassType === 'rocks' && (
                            <g>
                                <path
                                    d="M58 68 L182 68 L172 222 Q170 236 156 236 L84 236 Q70 236 68 222 Z"
                                    fill={`url(#${shineId})`}
                                    stroke={rimStroke}
                                    strokeWidth="2.2"
                                />
                                <path
                                    d="M72 224 L168 224 L166 238 Q164 248 152 248 L88 248 Q76 248 74 238 Z"
                                    fill="rgba(232,220,196,0.12)"
                                    stroke="rgba(232,220,196,0.5)"
                                    strokeWidth="1.8"
                                />
                            </g>
                        )}

                        {glassType === 'coupe' && (
                            <g>
                                <path
                                    d="M36 74 L204 74 Q202 152 120 156 Q38 152 36 74 Z"
                                    fill={`url(#${shineId})`}
                                    stroke={rimStroke}
                                    strokeWidth="2.2"
                                />
                                <line x1="120" y1="156" x2="120" y2="246" stroke="rgba(232,220,196,0.65)" strokeWidth="3" />
                                <ellipse cx="120" cy="248" rx="44" ry="7" fill="rgba(232,220,196,0.14)" stroke="rgba(232,220,196,0.65)" strokeWidth="2" />
                            </g>
                        )}

                        {glassType === 'highball' && (
                            <g>
                                <path
                                    d="M74 36 L166 36 L158 242 Q156 252 146 252 L94 252 Q84 252 82 242 Z"
                                    fill={`url(#${shineId})`}
                                    stroke={rimStroke}
                                    strokeWidth="2.2"
                                />
                                <line x1="84" y1="238" x2="156" y2="238" stroke="rgba(232,220,196,0.35)" strokeWidth="1.5" />
                            </g>
                        )}

                        {glassType === 'martini' && (
                            <g>
                                <path
                                    d="M32 68 L208 68 L120 164 Z"
                                    fill={`url(#${shineId})`}
                                    stroke={rimStroke}
                                    strokeWidth="2.2"
                                    strokeLinejoin="round"
                                />
                                <line x1="120" y1="164" x2="120" y2="248" stroke="rgba(232,220,196,0.65)" strokeWidth="3" />
                                <ellipse cx="120" cy="250" rx="44" ry="7" fill="rgba(232,220,196,0.14)" stroke="rgba(232,220,196,0.65)" strokeWidth="2" />
                            </g>
                        )}
                    </g>
                </svg>

                {hasSolidExtras && (
                    <div className="text-muted mb-1" style={{ fontSize: '0.72rem' }}>
                        Liquid volume only (excludes ice, garnishes &amp; pinches)
                    </div>
                )}

                {isOverflow && (
                    <div
                        role="alert"
                        className="small rounded px-2 py-1 mt-1 mb-2"
                        style={{
                            background: 'rgba(180, 42, 42, 0.2)',
                            border: '1px solid rgba(244, 138, 138, 0.5)',
                            color: '#f8b4b4',
                            fontSize: '0.78rem',
                        }}
                    >
                        Glass overflowing (+{overflowMl} ml over {bounds.capacity} ml capacity). Try a larger glass or reduce amounts.
                    </div>
                )}

                {allParsed.length === 0 ? (
                    <p className="text-muted small mb-0">Add ingredients to watch each bottle pour and blend.</p>
                ) : showItemTags ? (
                    <div className="d-flex flex-wrap justify-content-center gap-1 mt-1">
                        {allParsed.map((item, idx) => (
                            <span className="ing-tag" key={idx}>
                                <span
                                    className="drink-dot me-1"
                                    style={{ background: item.hex, verticalAlign: 'middle' }}
                                />
                                {item.name} · {item.quantity} {item.unit}
                            </span>
                        ))}
                    </div>
                ) : null}
            </div>
        </div>
    )
}

export default CocktailGlass