import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

function Navbar() {
    const [open, setOpen] = useState(false)

    return (
        <nav className="navbar navbar-expand-md navbar-dark speakeasy-navbar">
            <div className="container">
                <Link className="navbar-brand" to="/" onClick={() => setOpen(false)}>
                    Cocktail Cabinet
                </Link>
                <button
                    className="navbar-toggler border-0"
                    type="button"
                    aria-label="Toggle navigation"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                >
                    <span className="navbar-toggler-icon" />
                </button>
                <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
                    <div className="navbar-nav ms-auto gap-1 mt-2 mt-md-0">
                        <NavLink className="nav-link" to="/" end onClick={() => setOpen(false)}>
                            Cocktails
                        </NavLink>
                        <NavLink className="nav-link" to="/cabinet" onClick={() => setOpen(false)}>
                            My Cabinet
                        </NavLink>
                        <NavLink className="nav-link" to="/studio" onClick={() => setOpen(false)}>
                            Mix Studio
                        </NavLink>
                    </div>
                </div>
            </div>
        </nav>
    )
}

export default Navbar