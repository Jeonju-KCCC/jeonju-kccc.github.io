#!/bin/sh
# 휴대폰(특히 카톡 안 브라우저)이 예전 파일을 계속 쓰지 않도록,
# 우리 홈페이지의 js·css 주소 뒤에 붙은 ?v=버전 을 한꺼번에 새 값으로 바꾼다.
# 사용: sh tools/bump-version.sh        (버전 = 지금 날짜시각, 예: 202612151230)
set -e
cd "$(dirname "$0")/.."
NEW=$(date +%Y%m%d%H%M)
# 1) 처음 한 번: ?v= 가 없는 우리 파일 주소에 붙이기
perl -pi -e "s{(src=\"js/[^\"?]+\\.js)\"}{\$1?v=$NEW\"}g; s{(href=\"css/[^\"?]+\\.css)\"}{\$1?v=$NEW\"}g" *.html
find js -name '*.js' -not -path 'js/lib/vendor/*' -print0 | xargs -0 perl -pi -e "s{(from '\\.{1,2}/[^'?]+\\.js)'}{\$1?v=$NEW'}g; s{(import\\('\\.{1,2}/[^'?]+\\.js)'}{\$1?v=$NEW'}g"
# 2) 이미 붙어 있으면 새 값으로 바꾸기
perl -pi -e "s{\\?v=\\d{12}}{?v=$NEW}g" *.html
find js -name '*.js' -not -path 'js/lib/vendor/*' -print0 | xargs -0 perl -pi -e "s{\\?v=\\d{12}}{?v=$NEW}g"
echo "버전: $NEW"
