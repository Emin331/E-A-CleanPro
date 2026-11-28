import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Booking from "./components/Booking";
import Price from "./components/Price";
import Contact from "./components/Contact";
import Logo from "./components/Logo";
import { BUSINESS } from "./config";

function App() {
    return (
        <>
            <Navbar />

            <main>
                <Hero />
                <Booking />
                <Price />
                <Contact />
            </main>

            <footer>
                <div className="container footer">
                    <Logo />
                    <p>
                        © {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.
                    </p>
                </div>
            </footer>
        </>
    );
}

export default App;
