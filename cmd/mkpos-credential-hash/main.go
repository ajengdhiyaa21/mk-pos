package main

import (
	"fmt"
	"os"
	"strings"

	"golang.org/x/crypto/ssh/terminal"
	"mk-pos/internal/auth"
)

func main() {
	if len(os.Args) != 2 || strings.TrimSpace(os.Args[1]) == "" || strings.ContainsAny(os.Args[1], " \t=\r\n") {
		fmt.Fprintln(os.Stderr, "usage: go run ./cmd/mkpos-credential-hash <username>")
		os.Exit(2)
	}
	fmt.Fprint(os.Stderr, "Password: ")
	password, err := terminal.ReadPassword(int(os.Stdin.Fd()))
	fmt.Fprintln(os.Stderr)
	if err != nil {
		fmt.Fprintf(os.Stderr, "read password: %v\n", err)
		os.Exit(1)
	}
	hash, err := auth.ProvisionHash(string(password), auth.DefaultBcryptCost)
	if err != nil {
		fmt.Fprintf(os.Stderr, "provision credential: %v\n", err)
		os.Exit(1)
	}
	fmt.Printf("%s=%s\n", os.Args[1], hash)
}
