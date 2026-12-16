// Source: https://kr.churchofjesuschrist.org/about-us/contact-us/location?lang=kor (fetched 2026-12-16).
// Also cross-checked with ~/Workspace/conference stakeWardData.ts (adds 서울 남 YSA 지부).
// English names: no official English page exists; romanized (Revised Romanization) with church naming patterns.
import { writeFileSync } from 'node:fs';

const W = (ko, en) => ({ ko, en });
const units = [
  ['seoul', 'stake', '서울 스테이크', 'Seoul Korea Stake', [
    W('녹번 와드', 'Nokbeon Ward'), W('신당 와드', 'Sindang Ward'), W('신촌 와드', 'Sinchon Ward'), W('일산 와드', 'Ilsan Ward'),
    W('파주 와드', 'Paju Ward'), W('중앙 농아 지부', 'Central Deaf Branch')]],
  ['seoul-east', 'stake', '서울 동 스테이크', 'Seoul Korea East Stake', [
    W('강북1 와드', 'Gangbuk 1st Ward'), W('강북2 와드', 'Gangbuk 2nd Ward'), W('교문 와드', 'Gyomun Ward'),
    W('동대문 와드', 'Dongdaemun Ward'), W('의정부 와드', 'Uijeongbu Ward'), W('춘천 와드', 'Chuncheon Ward')]],
  ['seoul-west', 'stake', '서울 서 스테이크', 'Seoul Korea West Stake', [
    W('김포 와드', 'Gimpo Ward'), W('부천 와드', 'Bucheon Ward'), W('영등포 와드', 'Yeongdeungpo Ward'),
    W('인천1 와드', 'Incheon 1st Ward'), W('인천2 와드', 'Incheon 2nd Ward'), W('청라 와드', 'Cheongna Ward')]],
  ['seoul-south', 'stake', '서울 남 스테이크', 'Seoul Korea South Stake', [
    W('강남1 와드', 'Gangnam 1st Ward'), W('강남2 와드', 'Gangnam 2nd Ward'), W('송파 와드', 'Songpa Ward'),
    W('안산 와드', 'Ansan Ward'), W('안양 와드', 'Anyang Ward'), W('YSA 지부', 'YSA Branch')]],
  ['gyeonggi', 'stake', '경기 스테이크', 'Gyeonggi Korea Stake', [
    W('곡반정 와드', 'Gokbanjeong Ward'), W('분당 와드', 'Bundang Ward'), W('수지 와드', 'Suji Ward'), W('신갈 와드', 'Singal Ward'),
    W('신풍 와드', 'Sinpung Ward'), W('안성 지부', 'Anseong Branch'), W('이천 와드', 'Icheon Ward'), W('평택 와드', 'Pyeongtaek Ward')]],
  ['daejeon', 'stake', '대전 스테이크', 'Daejeon Korea Stake', [
    W('공주 와드', 'Gongju Ward'), W('논산 지부', 'Nonsan Branch'), W('대전1 와드', 'Daejeon 1st Ward'), W('대전2 와드', 'Daejeon 2nd Ward'),
    W('서산 지부', 'Seosan Branch'), W('세종 와드', 'Sejong Ward')]],
  ['cheongju', 'stake', '청주 스테이크', 'Cheongju Korea Stake', [
    W('상당 와드', 'Sangdang Ward'), W('온양 지부', 'Onyang Branch'), W('제천 지부', 'Jecheon Branch'), W('천안 와드', 'Cheonan Ward'),
    W('충주 와드', 'Chungju Ward'), W('흥덕 와드', 'Heungdeok Ward')]],
  ['jeonju', 'stake', '전주 스테이크', 'Jeonju Korea Stake', [
    W('군산 와드', 'Gunsan Ward'), W('김제 지부', 'Gimje Branch'), W('남원 지부', 'Namwon Branch'), W('익산 와드', 'Iksan Ward'),
    W('덕진 와드', 'Deokjin Ward'), W('정읍 와드', 'Jeongeup Ward'), W('완산 와드', 'Wansan Ward')]],
  ['gwangju', 'stake', '광주 스테이크', 'Gwangju Korea Stake', [
    W('나주 지부', 'Naju Branch'), W('농성 와드', 'Nongseong Ward'), W('목포 와드', 'Mokpo Ward'), W('첨단 와드', 'Cheomdan Ward'),
    W('충장 와드', 'Chungjang Ward')]],
  ['busan', 'stake', '부산 스테이크', 'Busan Korea Stake', [
    W('광안 와드', 'Gwangan Ward'), W('괴정 지부', 'Goejeong Branch'), W('구포 지부', 'Gupo Branch'), W('금정 와드', 'Geumjeong Ward'),
    W('김해 와드', 'Gimhae Ward'), W('부산 와드', 'Busan Ward'), W('연산 와드', 'Yeonsan Ward'), W('온천 와드', 'Oncheon Ward'),
    W('해운대 와드', 'Haeundae Ward')]],
  ['daegu', 'stake', '대구 스테이크', 'Daegu Korea Stake', [
    W('경산 지부', 'Gyeongsan Branch'), W('구미 와드', 'Gumi Ward'), W('김천 지부', 'Gimcheon Branch'), W('상인 와드', 'Sangin Ward'),
    W('수성 와드', 'Suseong Ward'), W('안동 지부', 'Andong Branch'), W('중리 와드', 'Jungni Ward')]],
  ['changwon', 'stake', '창원 스테이크', 'Changwon Korea Stake', [
    W('거제 지부', 'Geoje Branch'), W('도계 와드', 'Dogye Ward'), W('마산 와드', 'Masan Ward'), W('밀양 지부', 'Miryang Branch'),
    W('사천 지부', 'Sacheon Branch'), W('진주 와드', 'Jinju Ward'), W('진해 와드', 'Jinhae Ward'), W('통영 지부', 'Tongyeong Branch')]],
  ['gangneung', 'district', '강릉 지방부', 'Gangneung Korea District', [
    W('강릉 지부', 'Gangneung Branch'), W('동해 지부', 'Donghae Branch'), W('속초 지부', 'Sokcho Branch'), W('원주 지부', 'Wonju Branch'),
    W('태백 지부', 'Taebaek Branch')]],
  ['seoul-military', 'district', '서울 미군 지방부', 'Seoul Korea Military District', [
    W('군산 군인 지부', 'Kunsan Military Branch'), W('노던 군인 지부', 'Northern Military Branch'), W('대구 군인 지부', 'Daegu Military Branch'),
    W('서울 영어 지부', 'Seoul English Branch'), W('송도 영어 지부', 'Songdo English Branch'), W('오산 군인 지부', 'Osan Military Branch'),
    W('험프리 군인 지부', 'Humphreys Military Branch')]],
  ['suncheon', 'district', '순천 지방부', 'Suncheon Korea District', [
    W('광양 지부', 'Gwangyang Branch'), W('순천 지부', 'Suncheon Branch'), W('여수 지부', 'Yeosu Branch')]],
  ['ulsan', 'district', '울산 지방부', 'Ulsan Korea District', [
    W('경주 지부', 'Gyeongju Branch'), W('방어진 지부', 'Bangeojin Branch'), W('신정 지부', 'Sinjeong Branch'), W('포항 지부', 'Pohang Branch'),
    W('호계 지부', 'Hogye Branch')]],
  ['jeju', 'district', '제주 지방부', 'Jeju Korea District', [
    W('서귀포 지부', 'Seogwipo Branch'), W('제주 지부', 'Jeju Branch')]],
].map(([id, type, ko, en, wards]) => ({ id, type, ko, en, wards }));

writeFileSync(new URL('../src/data/units.json', import.meta.url), JSON.stringify(units, null, 2) + '\n');
console.log(units.length, units.reduce((n, u) => n + u.wards.length, 0));
