// Package web membungkus template dan aset statis ke dalam binary (go:embed).
package web

import "embed"

//go:embed templates static
var FS embed.FS
