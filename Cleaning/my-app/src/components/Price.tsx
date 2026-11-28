const PRICES = [
    { icon: "🛏️", label: "1 Room", price: "80 zł" },
    { icon: "🍳", label: "1 Kitchen", price: "60 zł" },
    { icon: "🚿", label: "1 Bathroom", price: "60 zł" }
];

function Price() {
    return (
        <section id="pricing" className="section pricing">
            <div className="container">
                <div className="section-heading">
                    <p className="label">OUR PRICES</p>
                    <h2>Simple & Transparent Pricing</h2>
                    <p>Our starting prices for house cleaning.</p>
                </div>

                <div className="price-card">
                    {PRICES.map((item) => (
                        <div key={item.label} className="price-row">
                            <span>
                                <span aria-hidden="true">{item.icon}</span> {item.label}
                            </span>
                            <strong>{item.price}</strong>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default Price;
