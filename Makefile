.PHONY: help install prebuild android android-release android-bundle dev clean typecheck eas-build

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install npm dependencies
	npm install --legacy-peer-deps

prebuild: install ## Generate native Android project (runs Expo prebuild)
	npx expo prebuild --platform android --clean
	@echo "✅ Prebuild complete."

android: prebuild ## Build and run debug APK on connected device/emulator
	npx expo run:android

android-release: ## Build signed release APK (needs KEYSTORE_PASS env var)
	@test -f release.keystore || (echo "❌ release.keystore not found." && \
		echo "   Generate with:" && \
		echo "   keytool -genkeypair -v -storetype PKCS12 -keystore release.keystore -alias water-reminder -keyalg RSA -keysize 2048 -validity 10000" && \
		exit 1)
	@test -n "$$KEYSTORE_PASS" || (echo "❌ KEYSTORE_PASS env var not set." && \
		echo "   Run: export KEYSTORE_PASS=your_password" && exit 1)
	KEYSTORE_PASS="$$KEYSTORE_PASS" $(MAKE) prebuild
	cd android && ./gradlew assembleRelease -x lint -x test
	@echo ""
	@echo "✅ Release APK: android/app/build/outputs/apk/release/app-release.apk"

android-bundle: ## Build signed release AAB (needs KEYSTORE_PASS env var)
	@test -f release.keystore || (echo "❌ release.keystore not found." && exit 1)
	@test -n "$$KEYSTORE_PASS" || (echo "❌ KEYSTORE_PASS env var not set." && exit 1)
	KEYSTORE_PASS="$$KEYSTORE_PASS" $(MAKE) prebuild
	cd android && ./gradlew bundleRelease -x lint -x test
	@echo ""
	@echo "✅ Release AAB: android/app/build/outputs/bundle/release/app-release.aab"

dev: install ## Start Expo dev server
	npx expo start

clean: ## Remove generated native projects and build artifacts
	rm -rf android ios node_modules/.cache
	@echo "✅ Cleaned. Run 'make prebuild' to regenerate."

typecheck: ## Run TypeScript type checking
	npx tsc --noEmit

eas-build: ## Build using EAS Build (cloud, requires eas-cli)
	npx eas build --platform android --profile preview
