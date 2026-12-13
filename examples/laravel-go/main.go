package main

import (
	"embed"
	"hash/maphash"
	"log"
	"net/http"
	"slices"
	"strings"
	"sync"
	"unicode/utf8"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/crypt"
	"go.laravel.com/inertia"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

//go:embed app.html
var views embed.FS

type draft struct {
	Subject  string
	Revision int
}

type saveRequest struct {
	Subject  string `json:"subject"`
	Revision *int   `json:"revision"`
}

func showSubject(r *web.Request) *web.Response {
	saved, _ := r.Session().Value[draft]("draft")
	return inertia.Render("Subject", inertia.Props{"savedSubject": saved.Subject, "revision": saved.Revision})
}

func (reviews *reviewStore) saveSubject(r *web.Request) *web.Response {
	back := web.Redirect("/")
	form, err := r.Bind[saveRequest]()
	if err != nil {
		return back.WithError("subject", "Invalid draft. Reload the page and try again.")
	}
	subject := strings.TrimSpace(form.Subject)
	saved, _ := r.Session().Value[draft]("draft")
	switch {
	case form.Revision == nil || *form.Revision != saved.Revision:
		return back.WithError("subject", "This draft has changed. Review the latest version and try again.")
	case subject == "":
		return back.WithError("subject", "Enter a subject line.")
	case utf8.RuneCountInString(subject) > 60:
		return back.WithError("subject", "Shorten the subject to 60 characters or fewer.")
	}
	r.Session().Put("draft", draft{Subject: subject, Revision: saved.Revision + 1})
	reviews.invalidate(r.Session().ID())
	return back
}

// Serialize each session’s load, revision check and save, including GET requests
// which also persist session data. A fixed number of locks bounds memory in
// this single-process demo. Multi-instance apps need an atomic shared store.
func draftMiddleware(m *laravel.Middleware, cfg *config.Config) {
	var locks [64]sync.Mutex
	seed := maphash.MakeSeed()
	serialize := web.MiddlewareFunc(func(r *web.Request, next web.Next) *web.Response {
		id := r.CookieValue(cfg.Session.Cookie)
		if id == "" {
			return next(r)
		}
		lock := &locks[maphash.String(seed, id)%uint64(len(locks))]
		lock.Lock()
		defer lock.Unlock()
		return next(r)
	})
	// The cookie is already decrypted here. Preserve Laravel's CSRF middleware.
	sessionIndex := slices.IndexFunc(m.Web, func(item web.Middleware) bool {
		_, ok := item.(middleware.StartSession)
		return ok
	})
	if sessionIndex < 0 {
		panic("draft demo requires Laravel's session middleware")
	}
	m.Web = slices.Insert(m.Web, sessionIndex, web.Middleware(serialize))
	m.Web.Append(inertia.Middleware{})
}

func application() (*laravel.App, error) {
	reviews := newReviewStore()
	return laravel.New(laravel.Options{
		Env: config.NewEnv(map[string]string{
			"APP_ENV": "local", "APP_KEY": crypt.GenerateKey(crypt.AES256CBC),
			"SESSION_DRIVER": "memory", "CACHE_STORE": "memory", "INERTIA_SSR": "false",
		}),
		Views:      views,
		Middleware: draftMiddleware,
		Routes: laravel.Routes{Web: func(router *routing.Router, _ *config.Config) {
			router.Get("/", showSubject)
			router.Get("/dashboard", showDashboard)
			router.Get("/pipeline", showPipeline)
			router.Post("/pipeline", moveCampaign)
			router.Post("/draft", reviews.saveSubject)
			router.Get("/review", reviews.status)
			router.Post("/review/start", reviews.command("start"))
			router.Post("/review/cancel", reviews.command("cancel"))
			router.Post("/review/approve", reviews.command("approve"))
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
	mux.HandleFunc("GET /controls", showControls)
	mux.Handle("/dist/", http.StripPrefix("/dist/", http.FileServer(http.Dir("dist"))))
	mux.Handle("/", app)
	log.Print("Fjord demo at http://127.0.0.1:8088")
	log.Print(http.ListenAndServe("127.0.0.1:8088", mux))
}
