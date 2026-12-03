# amadeus-threat-card

## 목차
- [개요](#개요)
  - [스크린샷](#스크린샷)
  - [링크](#링크)
- [개발과정](#개발과정)
  - [사용 프레임워크 및 툴](#사용-프레임워크-및-툴)
  - [배운 것들](#배운-것들)
  - [개선점](#개선점)
  - [유용한 문서들](#유용한-문서들)
- [개발자](#개발자)

## 개요


TRPG 게임인 '신화창세RPG 아마데우스'에서 사용하는 카드를 빠르게 생성하기 위한 사이트입니다.
데이터를 입력하면 지정된 위치에 텍스트가 들어가고, 저장버튼으로 텍스트가 합성된 이미지를 다운로드를 할 수 있습니다.

### 스크린샷

![desktop](./screenshot.png)

### 링크

- Live Site URL: [http://bundasse.dothome.co.kr/](http://bundasse.dothome.co.kr/)

## 개발과정

### 사용 프레임워크 및 툴

- HTML5
- CSS3
- Flexbox
- [Vue.js](https://vuejs.org/) - JS framework
- [Tailwind Css](https://tailwindcss.com/) - CSS framework
- [dom-to-image](https://github.com/tsayen/dom-to-image) - 이미지 위에 텍스트를 입혀서 파일로 저장할 수 있는 라이브러리
- [Filesaver](https://github.com/eligrey/FileSaver.js/) - 파일 저장 라이브러리

### 배운 것들

dom-to-image를 사용해서 이미지와 문자열을 합쳐 새로운 이미지로 생성하는 과정을 구현해냈다.

정규표현식을 이용해 input에 숫자, 영어, 혹은 원하는 문자만 입력할 수 있게 만들었다. 이전에는 선생님들이 가르쳐준 정규식이나 인터넷에 검색해서 나온 정규식을 활용하기만 했는데, 이번에 정규표현식의 문법이나 형식을 좀 더 자세히 공부할 수 있었다

## 개발자

- Github - [bundasse](https://github.com/bundasse)
