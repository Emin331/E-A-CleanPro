import { useState, type FormEvent } from "react";
import { sendContactMessage } from "../api";
import { BUSINESS } from "../config";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Contact() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [feedback, setFeedback] = useState("");

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();

        const errors: string[] = [];
        if (!name.trim()) errors.push("Please enter your name.");
        if (!EMAIL_RE.test(email.trim())) errors.push("Please enter a valid email.");
        if (!message.trim()) errors.push("Please write a message.");
        if (errors.length > 0) {
            setStatus("error");
            setFeedback(errors.join(" "));
            return;
        }

        setStatus("loading");
        setFeedback("");
        try {
            const result = await sendContactMessage({ name, email, message });
            setStatus("success");
            setFeedback(result.message || "Thanks! We'll get back to you shortly.");
            setName("");
            setEmail("");
            setMessage("");
        } catch (err) {
            setStatus("error");
            setFeedback(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        }
    }

    return (
        <section id="contact" className="section">
            <div className="container">
                <div className="section-heading">
                    <p className="label">CONTACT US</p>
                    <h2>Get In Touch</h2>
                    <p>Have a question? Contact us and our team will be happy to help.</p>
                </div>

                <div className="contact-simple">
                    <div className="contact-item">
                        <div className="contact-item-icon" aria-hidden="true">📞</div>
                        <h3>Phone</h3>
                        <p>
                            <a href={`tel:${BUSINESS.phoneLink}`}>{BUSINESS.phoneDisplay}</a>
                        </p>
                    </div>

                    <div className="contact-item">
                        <div className="contact-item-icon" aria-hidden="true">📍</div>
                        <h3>Location</h3>
                        <p>{BUSINESS.city}</p>
                    </div>
                </div>

                <form className="booking-form contact-form" onSubmit={handleSubmit} noValidate>
                    <h3 className="contact-form-title">Send us a message</h3>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="contact-name">Your Name</label>
                            <input
                                id="contact-name"
                                type="text"
                                autoComplete="name"
                                maxLength={100}
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="contact-email">Email</label>
                            <input
                                id="contact-email"
                                type="email"
                                autoComplete="email"
                                maxLength={200}
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="contact-message">Message</label>
                        <textarea
                            id="contact-message"
                            rows={4}
                            maxLength={1000}
                            required
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                        />
                    </div>

                    <button type="submit" className="booking-button" disabled={status === "loading"}>
                        {status === "loading" ? "Sending..." : "Send Message"}
                    </button>

                    <div aria-live="polite">
                        {status === "success" && <div className="success-message">✓ {feedback}</div>}
                        {status === "error" && <div className="error-message">✕ {feedback}</div>}
                    </div>
                </form>
            </div>
        </section>
    );
}

export default Contact;
