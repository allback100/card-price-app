import { useRef, useState, useEffect } from 'react';
import { BackHandler, StyleSheet, View, Text, Pressable, Linking } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';

const URL = 'https://allback100.github.io/card-price-app/';

export default function App() {
  const web = useRef(null);
  const [canBack, setCanBack] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack && web.current) { web.current.goBack(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [canBack]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        {failed ? (
          <View style={styles.center}>
            <Text style={styles.msg}>화면을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</Text>
            <Pressable style={styles.btn} onPress={() => { setFailed(false); web.current && web.current.reload(); }}>
              <Text style={styles.btnText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : null}
        <WebView
          ref={web}
          source={{ uri: URL }}
          style={[styles.root, failed && { display: 'none' }]}
          textZoom={100}
          domStorageEnabled
          javaScriptEnabled
          cacheEnabled
          setSupportMultipleWindows={false}
          onNavigationStateChange={(s) => setCanBack(s.canGoBack)}
          onError={() => setFailed(true)}
          onShouldStartLoadWithRequest={(req) => {
            if (req.url.startsWith(URL) || req.url === 'about:blank') return true;
            Linking.openURL(req.url);
            return false;
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  msg: { fontSize: 16, color: '#16181D', textAlign: 'center', lineHeight: 24 },
  btn: { height: 48, paddingHorizontal: 24, borderRadius: 12, backgroundColor: '#2F5BEA', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
