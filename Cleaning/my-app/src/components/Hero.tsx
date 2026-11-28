import { BUSINESS } from "../config";

function Hero() {
    return (
        <section id="home" className="hero">

            <div className="container hero-inner">

                <div className="hero-content">

                    <p className="label">
                        PROFESSIONAL CLEANING SERVICE
                    </p>

                    <h1>
                        A Cleaner Home.
                        <br />
                        A Better Life.
                    </h1>

                    <p className="hero-description">
                        Professional and reliable house cleaning
                        services for a fresh and comfortable home.
                    </p>

                    <div className="hero-buttons">

                        <a
                            href="#booking"
                            className="primary-button"
                        >
                            Book a Cleaning
                        </a>

                        <a
                            href={`tel:${BUSINESS.phoneLink}`}
                            className="secondary-button"
                        >
                            Call Us
                        </a>

                    </div>

                </div>

                <div className="hero-box">

                    <div className="hero-icon" aria-hidden="true">
                        🧹
                    </div>

                    <h3>
                        House Cleaning
                    </h3>

                    <p>
                        Professional cleaning for a
                        fresh and comfortable home.
                    </p>

                    <div className="hero-check">
                        ✓ Professional cleaners
                    </div>

                    <div className="hero-check">
                        ✓ Reliable service
                    </div>

                    <div className="hero-check">
                        ✓ Easy booking
                    </div>

                </div>

            </div>

        </section>
    );
}

export default Hero;
