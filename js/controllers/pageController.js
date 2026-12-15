// [Controller · 주방] 데이터를 부르지 않는 안내 페이지(개인정보 처리방침 등)용.
// 공지 띠·머리말·푸터만 그린다.

import { renderTopbar, renderHeader, renderFooter } from '../views/common.js?v=202612160837';

renderTopbar();
renderHeader(document.body.dataset.page);
renderFooter();
