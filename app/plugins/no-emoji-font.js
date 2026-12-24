// 안드로이드 부품(androidx emoji2)이 앱을 켤 때마다 구글 서비스에서 이모지 글꼴을 받아오는 걸 빼요.
// 최저픽은 화면을 웹으로 그려서 이 글꼴을 쓰지 않아요. 그런데 글꼴을 받는 1~2초 사이에
// 구글 서비스가 업데이트로 다시 시작하면, 안드로이드가 우리 앱까지 같이 꺼 버려요(가상 폰 검사에서 찾았어요).
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

const PROVIDER = 'androidx.startup.InitializationProvider';
const EMOJI = 'androidx.emoji2.text.EmojiCompatInitializer';

module.exports = (config) => withAndroidManifest(config, (c) => {
  AndroidConfig.Manifest.ensureToolsAvailable(c.modResults);
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  app.provider = app.provider || [];
  let p = app.provider.find((x) => x.$['android:name'] === PROVIDER);
  if (!p) {
    p = { $: { 'android:name': PROVIDER, 'android:authorities': '${applicationId}.androidx-startup', 'android:exported': 'false', 'tools:node': 'merge' } };
    app.provider.push(p);
  }
  p['meta-data'] = [...(p['meta-data'] || []).filter((m) => m.$['android:name'] !== EMOJI), { $: { 'android:name': EMOJI, 'tools:node': 'remove' } }];
  return c;
});
