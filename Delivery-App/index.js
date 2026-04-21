/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import messaging from '@react-native-firebase/messaging';

import { I18nextProvider } from 'react-i18next';
import i18n from './src/utils/i18n';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/utils/queryClient';

const originalWarn = console.warn;
console.warn = (...args) => {
    const message = args[0];
    if (typeof message === 'string' && message.includes('deprecated') && message.includes('React Native Firebase')) {
        return;
    }
    originalWarn.apply(console, args);
};


const messagingInstance = messaging();
messagingInstance.setBackgroundMessageHandler(async remoteMessage => {
  console.log('📱 Message handled in the background!', remoteMessage);
});


const Root = () => (
  <I18nextProvider i18n={i18n}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </I18nextProvider>
);

AppRegistry.registerComponent(appName, () => Root);
