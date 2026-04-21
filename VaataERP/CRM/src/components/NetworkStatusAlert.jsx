import React, { useState, useEffect } from "react";

const NetworkStatusAlert = () => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [show, setShow] = useState(false);
    const [type, setType] = useState("offline"); // "offline" | "online"

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            setType("online");
            setShow(true);

            // Auto hide after success
            setTimeout(() => setShow(false), 2500);
        };

        const handleOffline = () => {
            setIsOnline(false);
            setType("offline");
            setShow(true);
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, []);

    if (!show) return null;

    // --- COLOR THEMES ---
    const UI = {
        offline: {
            bg: "linear-gradient(135deg, #3e0909 0%, #4a0d0d 100%)",
            border: "rgba(220, 53, 69, 0.3)",
            iconBg: "#dc3545",
            sweep: "#dc3545",
            icon: "⚠",
            title: "Lost connection",
            text: "Please verify your network connection and try again.",
        },
        online: {
            bg: "linear-gradient(135deg, #0d3b1f 0%, #0b5e2b 100%)",
            border: "rgba(40, 167, 69, 0.3)",
            iconBg: "#28a745",
            sweep: "#28a745",
            icon: "✔",
            title: "Back Online",
            text: "Your internet connection has been restored.",
        },
    }[type];

    const handleTryAgain = () => {
        if (type === "offline") {
            if (navigator.onLine) {
                setType("online");
                setShow(true);
                setTimeout(() => setShow(false), 2500);
            }
        }
    };

    return (
        <div
            style={{
                position: "fixed",
                top: "1rem",
                right: "1rem",
                zIndex: 9999,
                animation: "slideInRight 0.3s ease-out",
            }}
        >
            <style>{`
                @keyframes slideInRight {
                    from { opacity: 0; transform: translateX(100px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                @keyframes sweep {
                    0% { left: -100%; }
                    100% { left: 100%; }
                }
            `}</style>

            <div
                style={{
                    background: UI.bg,
                    border: `1px solid ${UI.border}`,
                    borderRadius: "0.5rem",
                    padding: "1.5rem",
                    maxWidth: "380px",
                    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.5)",
                    backdropFilter: "blur(10px)",
                }}
            >
                {/* TOP SECTION */}
                <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem" }}>
                    {/* Icon Circle */}
                    <div
                        style={{
                            position: "relative",
                            width: "56px",
                            height: "56px",
                            flexShrink: 0,
                        }}
                    >
                        <div
                            style={{
                                width: "100%",
                                height: "100%",
                                borderRadius: "50%",
                                background: UI.iconBg + "22",
                                border: `2px solid ${UI.border}`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                position: "relative",
                                overflow: "hidden",
                            }}
                        >
                            {type === "offline" && (
                                <div
                                    style={{
                                        position: "absolute",
                                        width: "100%",
                                        height: "2px",
                                        background: `linear-gradient(90deg, transparent, ${UI.sweep}, transparent)`,
                                        top: "50%",
                                        animation: "sweep 2s infinite",
                                    }}
                                />
                            )}

                            <div
                                style={{
                                    width: "28px",
                                    height: "28px",
                                    background: UI.iconBg,
                                    borderRadius: "50%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    color: "white",
                                    fontWeight: "bold",
                                    fontSize: "18px",
                                    position: "relative",
                                    zIndex: 1,
                                }}
                            >
                                {UI.icon}
                            </div>
                        </div>
                    </div>

                    {/* Text */}
                    <div style={{ flex: 1 }}>
                        <h5
                            style={{
                                color: "#ffffff",
                                fontSize: "1.1rem",
                                fontWeight: 600,
                                margin: 0,
                            }}
                        >
                            {UI.title}
                        </h5>

                        <p
                            style={{
                                color: "#d0d0d0",
                                fontSize: "0.95rem",
                                margin: "0.3rem 0 0 0",
                            }}
                        >
                            {UI.text}
                        </p>
                    </div>
                </div>

                {/* Buttons only for OFFLINE */}
                {type === "offline" && (
                    <div
                        style={{
                            display: "flex",
                            gap: "0.75rem",
                            justifyContent: "flex-end",
                        }}
                    >
                        <button
                            onClick={() =>
                                alert("Open network settings manually.")
                            }
                            style={{
                                border: `1px solid ${UI.border}`,
                                color: "#d0d0d0",
                                backgroundColor: "transparent",
                                fontSize: "0.875rem",
                                padding: "0.5rem 1rem",
                                fontWeight: 500,
                                borderRadius: "0.375rem",
                                cursor: "pointer",
                            }}
                        >
                            Open network settings
                        </button>

                        <button
                            onClick={handleTryAgain}
                            style={{
                                backgroundColor: UI.iconBg,
                                border: "1px solid " + UI.iconBg,
                                color: "white",
                                fontSize: "0.875rem",
                                padding: "0.5rem 1.25rem",
                                fontWeight: 500,
                                borderRadius: "0.375rem",
                                cursor: "pointer",
                            }}
                        >
                            Try again
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default function App() {
    return (
        <div style={{ minHeight: "100vh", background: "#1a1a1a" }}>
            <NetworkStatusAlert />
        </div>
    );
}
