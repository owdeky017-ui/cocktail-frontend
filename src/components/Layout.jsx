import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'

function Layout() {
    return (
        <>
            <div className="ambient-glow" aria-hidden="true" />
            <div className="grain-overlay" aria-hidden="true" />
            <div className="app-shell d-flex flex-column min-vh-100">
                <Navbar />
                <main className="container py-4 flex-grow-1">
                    <Outlet />
                </main>
                <Footer />
            </div>
        </>
    )
}

export default Layout