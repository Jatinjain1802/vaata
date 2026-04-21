// React Native compatible EventEmitter
class AppEventEmitter {
    constructor() {
        this.listeners = {};
    }

    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    emit(event, ...args) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                try {
                    callback(...args);
                } catch (error) {
                    console.error(`Error in event listener for ${event}:`, error);
                }
            });
        }
    }

    removeListener(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
            if (this.listeners[event].length === 0) {
                delete this.listeners[event];
            }
        }
    }

    removeAllListeners(event) {
        if (event) {
            delete this.listeners[event];
        } else {
            this.listeners = {};
        }
    }

    once(event, callback) {
        const onceWrapper = (...args) => {
            callback(...args);
            this.removeListener(event, onceWrapper);
        };
        this.on(event, onceWrapper);
    }
}

const AppEventEmitterInstance = new AppEventEmitter();

export default AppEventEmitterInstance;
export { AppEventEmitterInstance as EventEmitter };

