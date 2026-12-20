import { useEffect, useRef } from 'react';
import { BackHandler, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const URL = 'https://allback100.github.io/card-price-app/';

export default function App() {
  const web = useRef(null);
  const canBack = useRef(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack.current) {
        web.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <WebView
          ref={web}
          source={{ uri: URL }}
          textZoom={100}
          domStorageEnabled
          javaScriptEnabled
          onNavigationStateChange={(s) => {
            canBack.current = s.canGoBack;
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
