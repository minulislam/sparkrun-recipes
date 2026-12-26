# Validator fixtures

One directory per rule check in `scripts/validate-recipes.mjs`. Each holds a minimal
`INDEX.md` and one recipe that breaks only that check, so
`node scripts/validate-recipes.mjs --strict --dir scripts/testdata/<check>` must exit 1
and report exactly that check. CI runs every fixture (`validate.yml`, step
"Validator rule fixtures").
