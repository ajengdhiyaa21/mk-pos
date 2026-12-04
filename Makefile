.PHONY: install css watch dev build run

install:           ## pasang dependensi Tailwind (sekali saja)
	npm install

css:               ## build CSS produksi
	npm run build:css

watch:             ## rebuild CSS otomatis saat template/JS berubah
	npm run watch:css

dev:               ## jalankan server mode dev (baca file dari ./web, tanpa embed)
	APP_ENV=development go run ./cmd/server

build: css         ## binary produksi (template + aset di-embed)
	go build -o bin/mk-pos ./cmd/server

run: build
	APP_ENV=production ./bin/mk-pos
