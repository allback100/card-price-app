import { useRef, useState, useEffect } from 'react';
import { Animated, BackHandler, Image, Keyboard, StyleSheet, View, Text, Pressable, Linking, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import { useShareIntent } from 'expo-share-intent';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import * as SplashScreen from 'expo-splash-screen';
import setup from './app.json';

const URL = 'https://allback100.github.io/card-price-app/';
// 웹이 "이 앱은 월말 알림을 보내고, 캡처를 공유받고, 사진 고르기 화면을 띄울 수 있다"는 것과 앱 버전(code)을 알 수 있게 알려줘요
const BRIDGE = 'window.__CPA_NATIVE = { remind: true, share: true, pick: true, mail: true, code: ' + setup.expo.android.versionCode + ' }; true;';
const CHANNEL = 'perf';
// 폰이 그려 주는 시작 화면(파란 바탕의 카드)은 똑같이 생긴 덮개(Cover)가 이어받을 때까지만 붙잡아 둬요
SplashScreen.preventAutoHideAsync().catch(() => {});
const letGo = () => { SplashScreen.hideAsync().catch(() => {}); };

// 웹이 계산해 준 알림 목록을 폰에 예약해요. 서버도 인터넷도 필요 없어요.
// 알림을 켤 때(ask)만 권한을 물어봐요. 권한이 없으면 false를 돌려줘요.
async function schedule(list, ask) {
  const now = Date.now(), ok = (Array.isArray(list) ? list : []).filter((x) => x && Number.isFinite(x.at) && x.at > now && typeof x.title === 'string' && typeof x.body === 'string').slice(0, 4);
  // 안드로이드는 이런 알림을 정해진 시각부터 1시간 안에 다른 알람과 묶어서 울려요. 시각은 지났는데 아직 안 울린 알림은 지우지 않고 기다려요
  const due = (n) => { const at = Number(n.trigger && n.trigger.value); return ok.length > 0 && at <= now && at > now - 3600000; };
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) if (!due(n)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  if (!ok.length) return true;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: '카드 실적 알림', importance: Notifications.AndroidImportance.DEFAULT });
  let p = await Notifications.getPermissionsAsync();
  if (!p.granted && ask) p = await Notifications.requestPermissionsAsync();
  if (!p.granted) return false;
  for (const x of ok) {
    await Notifications.scheduleNotificationAsync({
      content: { title: x.title.slice(0, 80), body: x.body.slice(0, 160) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: x.at, channelId: CHANNEL },
    });
  }
  return true;
}

// 공유받은 캡처를 읽어서 웹이 알아듣는 글자로 바꿔요. 다 읽은 임시 파일은 바로 지워요
async function readImage(f) {
  const file = new File(f.path.startsWith('file:') ? f.path : 'file://' + f.path);
  try { return 'data:' + (/^image\/[a-z+.-]+$/i.test(f.mimeType) ? f.mimeType : 'image/png') + ';base64,' + (await file.base64()); } finally { try { file.delete(); } catch (e) {} }
}

const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : null);

// 시작 덮개: 웹 화면이 그려질 때까지 하얀 빈 화면 대신 앱 아이콘과 같은 카드를 보여주고, 다 뜨면 부드럽게 걷어요. 오래 걸리면 글로 알려줘요
function Cover({ open, onDone }) {
  const fade = useRef(new Animated.Value(1)).current;
  const [slow, setSlow] = useState(false);
  // 그림을 읽은 직후에는 아직 화면에 안 그려졌을 수 있어서, 조금 뒤에 폰의 시작 화면을 걷어요(그림 없는 하늘색 화면이 잠깐 보이지 않게)
  const drawn = () => setTimeout(letGo, 150);
  useEffect(() => { const a = setTimeout(letGo, 1500), b = setTimeout(() => setSlow(true), 4000); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  useEffect(() => { if (open) Animated.timing(fade, { toValue: 0, duration: 240, useNativeDriver: true }).start(onDone); }, [open]);
  return (
    <Animated.View pointerEvents={open ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, styles.cover, { opacity: fade }]}>
      <Image source={require('./assets/splash.png')} style={styles.card} fadeDuration={0} onLoadEnd={drawn} accessible={false} />
      {slow ? <Text style={[styles.msg, styles.slow]}>불러오는 중이에요</Text> : null}
    </Animated.View>
  );
}

export default function App() {
  const web = useRef(null);
  // 다른 앱에서 '공유'한 캡처나 글: 웹 화면이 준비될 때까지 들고 있다가 넘겨요
  const { hasShareIntent, shareIntent, resetShareIntent, error } = useShareIntent();
  const ready = useRef(false);
  const inbox = useRef(null);
  const deliver = () => {
    if (!inbox.current || !ready.current || !web.current) return;
    const code = inbox.current; inbox.current = null;
    code.forEach((c) => web.current.injectJavaScript(c + ' true;'));
  };
  // 공유받은 사진을 열 수 없으면, 앱 안에서 직접 고르라고 웹 화면이 안내해요
  const sorry = () => { inbox.current = ['window.__shotBuf = null;', 'window.__shot && window.__shot("", true);']; deliver(); };
  useEffect(() => { if (error) { resetShareIntent(); sorry(); } }, [error]);
  // 사진을 웹 화면에 넘겨요. 사진이 커서 한 번에 넘기면 막힐 수 있어서, 조각으로 나눠 보내고 마지막에 끝이라고 알려요
  const give = (f) => readImage(f).then((data) => {
    const size = 300000, code = ['window.__shotBuf = null;'];
    for (let i = 0; i < data.length; i += size) code.push('window.__shot && window.__shot(' + JSON.stringify(data.slice(i, i + size)) + ', ' + (i + size >= data.length) + ');');
    inbox.current = code; deliver();
  }).catch(sorry);
  // 앱 안의 '결제창 캡처로 계산하기': 폰의 기본 사진 고르기 화면을 띄워요. 고른 사진만 받아서 사진 접근 권한이 필요 없어요
  const picking = useRef(false);
  const picked = (r) => { const a = r && !r.canceled && r.assets && r.assets[0]; if (a) give({ path: a.uri, mimeType: a.mimeType || '' }); };
  const pick = () => { if (picking.current) return; picking.current = true; ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }).then(picked).catch(sorry).finally(() => { picking.current = false; }); };
  // 사진을 고르는 동안 폰이 앱을 껐다가 다시 켰으면, 그때 고른 사진을 이어서 받아요
  useEffect(() => { ImagePicker.getPendingResultAsync().then((r) => picked(Array.isArray(r) ? r[0] : r)).catch(() => {}); }, []);
  useEffect(() => {
    if (!hasShareIntent) return;
    const image = (shareIntent.files || []).find((f) => f && f.path && /^image\//.test(f.mimeType || ''));
    const words = [shareIntent.text, shareIntent.webUrl].filter(Boolean).filter((v, i, a) => !a.some((w, j) => j < i && w.includes(v))).join(' ').slice(0, 1000);
    resetShareIntent();
    if (image) give(image);
    else if (words) { inbox.current = ['window.__app && window.__app.search(' + JSON.stringify(words) + ');']; deliver(); }
  }, [hasShareIntent]);
  // 예약은 한 번에 하나씩 차례로 해요(겹치면 같은 알림이 두 번 예약될 수 있어요)
  const queue = useRef(Promise.resolve());
  const [canBack, setCanBack] = useState(false);
  const [failed, setFailed] = useState(false);
  // 웹 화면을 새로 띄우기(turn이 바뀌면 새로 만들어져요)
  const [turn, setTurn] = useState(0);
  // 시작 덮개: on(덮음) → off(걷는 중) → null(없음)
  const [cover, setCover] = useState('on');
  const peel = useRef(null);
  const uncover = (ms) => { clearTimeout(peel.current); peel.current = setTimeout(() => setCover((c) => (c === 'on' ? 'off' : c)), ms); };
  const fresh = () => { ready.current = false; setCanBack(false); setFailed(false); setCover('on'); setTurn((n) => n + 1); };
  // 웹 화면을 못 불러왔으면 안내가 보이게 바로 걷고, 신호가 끝내 안 와도 20초 뒤에는 걷어요
  useEffect(() => { uncover(failed ? 0 : 20000); }, [failed, turn]);
  // 메모리가 부족하면 안드로이드가 웹 화면만 끌 때가 있어요. 빈 화면으로 남지 않게 새로 띄우고, 1분에 세 번 넘게 꺼지면 안내를 보여줘요
  const gone = useRef([]);
  const onGone = () => { const now = Date.now(); gone.current = [...gone.current.filter((t) => now - t < 60000), now]; if (gone.current.length > 3) setFailed(true); else fresh(); };
  // 글자판이 뜨면 그 높이만큼 웹 화면을 줄여서 입력 칸이 가려지지 않게 해요
  const [keys, setKeys] = useState(0);
  useEffect(() => {
    const on = Keyboard.addListener('keyboardDidShow', (e) => setKeys(Math.max(0, Math.round(e.endCoordinates.height)))), off = Keyboard.addListener('keyboardDidHide', () => setKeys(0));
    return () => { on.remove(); off.remove(); };
  }, []);
  // 화면색: 웹 설정(밝게/어둡게/기기 설정)이 보내 주는 값을 따르고, 오기 전에는 기기 설정을 써요
  const system = useColorScheme();
  const [webDark, setWebDark] = useState(null);
  const dark = webDark === null ? system === 'dark' : webDark;
  // 시계 자리(위)와 제스처 막대 자리(아래)는 웹이 알려 준 색으로 칠해요. 그래야 아래 메뉴와 한 덩어리로 이어져 보여요
  const [paint, setPaint] = useState(null);
  const bg = (!failed && paint && paint.top) || (dark ? '#0E1626' : '#EDF4FE');
  const foot = (!failed && paint && paint.bottom) || bg;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack && web.current) { web.current.goBack(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [canBack]);

  const onMessage = (e) => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch (err) { return; }
    if (!m) return;
    if (m.type === 'theme') setWebDark(!!m.dark);
    if (m.type === 'paint') setPaint({ top: hex(m.top), bottom: hex(m.bottom) });
    if (m.type === 'ready') { ready.current = true; deliver(); uncover(1500); }
    if (m.type === 'shown') uncover(60);
    if (m.type === 'pick') pick();
    if (m.type === 'remind') {
      queue.current = queue.current.then(() => schedule(m.list, !!m.ask)).catch(() => false).then((done) => {
        if (!done && web.current) web.current.injectJavaScript('window.__remindOff && window.__remindOff(); true;');
      });
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.root, { backgroundColor: foot }]} edges={['bottom']}>
      <SafeAreaView style={[styles.root, { backgroundColor: bg }]} edges={['top']}>
        <StatusBar style={cover === 'on' || !dark ? 'dark' : 'light'} />
        {failed ? (
          <View style={styles.center}>
            <Text style={[styles.msg, dark && { color: '#EAF1FC' }]}>화면을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</Text>
            <Pressable style={styles.btn} accessibilityRole="button" onPress={fresh}>
              <Text style={styles.btnText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : null}
        <WebView
          key={turn}
          ref={web}
          source={{ uri: URL }}
          originWhitelist={['*']} // 모든 주소를 아래 onShouldStartLoadWithRequest가 정해요. 빼면 웹뷰가 http가 아닌 주소를 묻지 않고 다른 앱으로 넘겨요
          style={[styles.root, { backgroundColor: bg }, failed && { display: 'none' }]}
          containerStyle={failed ? { display: 'none' } : { marginBottom: keys }}
          injectedJavaScriptBeforeContentLoaded={BRIDGE}
          onMessage={onMessage}
          textZoom={100}
          domStorageEnabled
          javaScriptEnabled
          cacheEnabled
          setSupportMultipleWindows={false}
          onNavigationStateChange={(s) => setCanBack(s.canGoBack)}
          onError={() => setFailed(true)}
          onHttpError={(e) => { const { url, statusCode } = e.nativeEvent; if (statusCode >= 400 && (url === URL || url === URL + 'index.html')) setFailed(true); }}
          onRenderProcessGone={onGone}
          onShouldStartLoadWithRequest={(req) => {
            if (req.url.startsWith(URL) || req.url === 'about:blank') return true;
            // 쇼핑몰은 폰에 설치된 쇼핑 앱이나 브라우저로 열어요
            if (/^https?:/i.test(req.url)) Linking.openURL(req.url).catch(() => {});
            // '의견 보내기'는 최저픽 문의 주소로만 메일 앱을 열어요
            if (/^mailto:allback100@naver\.com\?/i.test(req.url)) Linking.openURL(req.url).catch(() => { if (web.current) web.current.injectJavaScript('window.__mailFail && window.__mailFail(); true;'); });
            return false;
          }}
        />
      </SafeAreaView>
      </SafeAreaView>
      {cover ? <Cover key={turn} open={cover === 'off'} onDone={() => setCover(null)} /> : null}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  msg: { fontSize: 16, color: '#16233F', textAlign: 'center', lineHeight: 24 },
  btn: { minHeight: 48, paddingHorizontal: 24, borderRadius: 16, backgroundColor: '#2163E0', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  cover: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#C0DFFD' },
  card: { width: 190, height: 190 },
  slow: { position: 'absolute', bottom: '18%', color: '#FFFFFF' },
});
