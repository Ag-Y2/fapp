# Fasting Flow PWA

## Run locally

```sh
./serve.sh
```

Or choose a custom port:

```sh
./serve.sh 8080
```

Then open:

```text
http://localhost:4173
```

## Install as an app

- iPhone/iPad Safari: `공유` -> `홈 화면에 추가`
- Android/Chrome Desktop: 주소창의 설치 아이콘 또는 브라우저 메뉴의 설치 항목

## Notes

- PWA install and service worker do not work from `file://`
- Use `localhost` or a deployed HTTPS URL

## Search visibility

- The site includes Korean search and sharing metadata, WebApplication structured data, and `robots.txt`.
- Once the public HTTPS address is known, add that address as the canonical URL and `og:url`, create a `sitemap.xml` using the public URL, and reference it in `robots.txt`.
- Submit the deployed site and sitemap to search engine webmaster tools. Indexing is controlled by each search engine.
