// expo-share-intent 9.0.0(캡처 공유받기 부품)의 두 가지 문제를 앱을 만들 때 고쳐요.
//  1) 보낸 앱이 사진 정보를 비워서 주면 앱이 꺼져요 → 꺼지지 않고 오류만 알려요
//  2) 최근 앱 목록에서 다시 열거나 화면이 다시 만들어질 때 예전에 공유받은 사진을 또 읽어요 → 새로 공유할 때만 읽어요
// 부품이 바뀌어 고칠 자리를 못 찾으면 여기서 멈춰서 알려 줘요.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARK = '// 최저픽에서 고친 파일';
const MODULE = [
  [`            val queryResult: Cursor = resolver.query(uri, null, null, null, null)!!
            queryResult.moveToFirst()
            val fileName = queryResult.getString(queryResult.getColumnIndex(OpenableColumns.DISPLAY_NAME))
            val fileSize = queryResult.getString(queryResult.getColumnIndex(OpenableColumns.SIZE))
            queryResult.close()

            val mimeType = resolver.getType(uri)!!
`, `            var fileName: String? = null
            var fileSize: String? = null
            try {
                resolver.query(uri, null, null, null, null)?.use { c ->
                    if (c.moveToFirst()) {
                        val n = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                        if (n >= 0) fileName = c.getString(n)
                        val s = c.getColumnIndex(OpenableColumns.SIZE)
                        if (s >= 0) fileSize = c.getString(s)
                    }
                }
            } catch (e: Exception) {
                Log.w("ExpoShareIntent", "no file info", e)
            }

            val mimeType: String = resolver.getType(uri) ?: "image/png"
`],
  [`                handleShareIntent(ExpoShareIntentSingleton.intent!!);
`, `                try {
                    handleShareIntent(ExpoShareIntentSingleton.intent!!)
                } catch (e: Exception) {
                    notifyError("cannot read shared content: " + e.message)
                }
`],
  [`        OnNewIntent {
            handleShareIntent(it)
        }
`, `        OnNewIntent {
            try {
                handleShareIntent(it)
            } catch (e: Exception) {
                notifyError("cannot read shared content: " + e.message)
            }
        }
`],
];
const LISTENER = [
  [`        if (activity?.intent?.type != null) {
`, `        val fresh = savedInstanceState == null && ((activity?.intent?.flags ?: 0) and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0
        if (fresh && activity?.intent?.type != null) {
`],
];

function fix(file, list) {
  let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (s.includes(MARK)) return;
  for (const [from, to] of list) {
    if (s.split(from).length !== 2) throw new Error('캡처 공유 부품의 내용이 바뀌어서 고칠 자리를 찾지 못했어요: ' + path.basename(file) + '\n' + from);
    s = s.replace(from, () => to);
  }
  fs.writeFileSync(file, MARK + '\n' + s);
}

module.exports = (config) => withDangerousMod(config, ['android', (c) => {
  const root = path.dirname(require.resolve('expo-share-intent/package.json', { paths: [c.modRequest.projectRoot] }));
  const dir = path.join(root, 'android/src/main/java/expo/modules/shareintent');
  fix(path.join(dir, 'ExpoShareIntentModule.kt'), MODULE);
  fix(path.join(dir, 'ExpoShareIntentReactActivityLifecycleListener.kt'), LISTENER);
  return c;
}]);
