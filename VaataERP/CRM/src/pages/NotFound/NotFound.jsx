import React from 'react';
import { useNavigate } from 'react-router-dom';
import './NotFound.css';

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <div className="not-found-container">
            <div className="not-found-content">
                <div className="brand-logo">
                    <img src="/assets/img/Vaata-logo.png" alt="Vaata ERP" />
                </div>

                <div className="error-illustration">
                    <div className="circle-bg"></div>
                    <div className="error-code">404</div>
                </div>

                <div className="text-content">
                    <h2 className="error-title">Page Not Found</h2>
                    <p className="error-message">
                        It looks like you've ventured into uncharted territory. <br />
                        The page you are looking for might have been removed or is temporarily unavailable.
                    </p>

                    <button className="home-button" onClick={() => navigate('/')}>
                        <i className="isax isax-home-2" style={{ marginRight: '8px', fontSize: '18px' }}></i>
                        Back to Dashboard
                    </button>

                </div>
            </div>

            <div className="footer-links">
                <span onClick={() => navigate('/report-issues')}>Report an Issue</span>
                <span className="separator">•</span>
                <span onClick={() => window.location.reload()}>Reload Page</span>
            </div>
        </div>
    );
};

export default NotFound;
