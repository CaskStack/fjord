package main

import (
	"embed"
	"log"
	"net/http"
	"strings"
	"unicode/utf8"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/crypt"
	"go.laravel.com/inertia"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

//go:embed app.html
var views embed.FS

func checkSubject(r *web.Request) *web.Response {
	query := r.URL.Query()
	subject := strings.TrimSpace(query.Get("subject"))
	state, message := "idle", "Ready to check"
	if query.Has("subject") {
		switch {
		case subject == "":
			state, message = "error", "Enter a subject line."
		case utf8.RuneCountInString(subject) > 60:
			state, message = "error", "Shorten the subject to 60 characters or fewer."
		default:
			state, message = "success", "Subject length looks good."
		}
	}
	return inertia.Render("Subject", inertia.Props{"subject": subject, "state": state, "message": message})
}

func application() (*laravel.App, error) {
	return laravel.New(laravel.Options{
		Env: config.NewEnv(map[string]string{
			"APP_ENV": "local", "APP_KEY": crypt.GenerateKey(crypt.AES256CBC),
			"SESSION_DRIVER": "memory", "CACHE_STORE": "memory", "INERTIA_SSR": "false",
		}),
		Views: views,
		Middleware: func(m *laravel.Middleware, _ *config.Config) {
			m.Web.Append(inertia.Middleware{})
		},
		Routes: laravel.Routes{Web: func(router *routing.Router, _ *config.Config) {
			router.Get("/", checkSubject)
		}},
	})
}

func main() {
	app, err := application()
	if err != nil {
		log.Fatal(err)
	}
	defer app.Close()
	mux := http.NewServeMux()
	mux.Handle("/dist/", http.StripPrefix("/dist/", http.FileServer(http.Dir("dist"))))
	mux.Handle("/", app)
	log.Print("Fjord demo at http://127.0.0.1:8088")
	log.Print(http.ListenAndServe("127.0.0.1:8088", mux))
}
