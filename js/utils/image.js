// 사진을 홈페이지용으로 줄인다.
//  - 긴 쪽을 1600px 이하로 줄이고 JPEG 로 다시 만든다 (약 300KB 안팎)
//  - 새로 그린 사진이라 촬영 위치(GPS)·기기 정보(EXIF)가 남지 않는다
//  - 휴대폰 사진의 세로·가로 방향은 그대로 지킨다

const MAX_SIDE = 1600;
const TARGET_BYTES = 450 * 1024;
const QUALITIES = [0.82, 0.74, 0.66, 0.58];

function toBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('IMAGE_ENCODE'))), 'image/jpeg', quality);
  });
}

export async function shrinkPhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('IMAGE_UNSUPPORTED'); // 예: 컴퓨터 크롬에서 아이폰 HEIC 원본
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff'; // 투명한 PNG 바탕은 흰색으로
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let blob;
  for (const quality of QUALITIES) {
    blob = await toBlob(canvas, quality);
    if (blob.size <= TARGET_BYTES) break;
  }
  return blob;
}
