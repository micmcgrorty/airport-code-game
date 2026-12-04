import react from "@vitejs/plugin-react";
import { REACT_DOCTOR_RULES, RECOMMENDED_RULES } from "oxlint-plugin-react-doctor";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vite-plus";

import { ocrFiles } from "./src/scan/ocr-files.ts";

// React Doctor re-implements Oxlint's react and jsx-a11y rules, which run natively here, so its
// ports of other plugins' rules are dropped, except these, which Oxlint has no equivalent of.
const REACT_DOCTOR_PORTS_TO_KEEP = new Set([
	"no-adjust-state-on-prop-change",
	"no-chain-state-updates",
	"no-derived-state",
	"no-event-handler",
	"no-initialize-state",
	"no-pass-data-to-parent",
	"no-pass-live-state-to-parent",
	"no-reset-all-state-on-prop-change",
]);
const reactDoctorPorts = new Set(
	REACT_DOCTOR_RULES.filter(
		(rule) => rule.originallyExternal && !REACT_DOCTOR_PORTS_TO_KEEP.has(rule.id),
	).map((rule) => rule.key),
);
const reactDoctorRules = Object.fromEntries(
	Object.entries(RECOMMENDED_RULES).filter(([key]) => !reactDoctorPorts.has(key)),
);

export default defineConfig({
	plugins: [
		react(),
		ocrFiles(),
		// Installable, and works offline once it's loaded (see AGENTS.md "Offline").
		VitePWA({
			registerType: "autoUpdate",
			injectRegister: "script-defer",
			manifest: {
				name: "Airport Code Hunt",
				short_name: "Code Hunt",
				description:
					"Spot three letters in the wild that make an airport code. The more obscure the airport, the more points.",
				lang: "en-GB",
				start_url: "/",
				display: "standalone",
				orientation: "portrait",
				theme_color: "#111316",
				background_color: "#111316",
				icons: [
					{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
					{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
					{
						src: "/icons/maskable-512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable",
					},
				],
			},
			workbox: {
				// A new version takes over straight away, including the page that installed it, so the
				// first visit is ready for offline as soon as the app is cached.
				skipWaiting: true,
				clientsClaim: true,
				// The app shell and the airports are precached. The OCR files (about 7 MB, of which each
				// browser needs one core build) are cached the first time they're used instead.
				globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}", "airports.json"],
				// The social preview is only fetched by link previews, never by the app.
				globIgnores: ["ocr/**", "social-preview.png"],
				maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
				// The one page, offline. Other URLs still go to the network (and 404).
				navigateFallback: "/index.html",
				navigateFallbackAllowlist: [/^\/$/],
				runtimeCaching: [
					{
						// Versioned paths (see ocr-path.ts), so a cached file never needs checking.
						urlPattern: /\/ocr\//,
						handler: "CacheFirst",
						options: { cacheName: "ocr" },
					},
				],
			},
		}),
	],
	preview: {
		port: 4173,
		strictPort: true,
	},
	test: {
		include: ["src/**/*.test.ts"],
	},
	fmt: {
		useTabs: true,
		printWidth: 100,
		// airports.json is one airport per line, so diffs stay readable; formatting would spread it out.
		ignorePatterns: ["package-lock.json", "dist/**", "public/airports.json"],
	},
	lint: {
		plugins: ["typescript", "unicorn", "oxc", "import", "react", "jsx-a11y", "vitest"],
		jsPlugins: [{ name: "react-doctor", specifier: "oxlint-plugin-react-doctor" }],
		categories: {
			correctness: "error",
			suspicious: "warn",
		},
		rules: {
			...reactDoctorRules,
			"react/react-in-jsx-scope": "off",
			// Guards against server and browser formatting differently. The app only renders in the
			// browser, so formatting dates and numbers while rendering is fine.
			"react-doctor/no-locale-format-in-render": "off",
			"import/no-unassigned-import": ["warn", { allow: ["**/*.css"] }],
		},
		overrides: [
			{
				// The turn's images port makes object URLs here, and the turn releases each one through the
				// same port, which the rule can't follow. turn.test.ts checks every image is released.
				files: ["src/app/object-urls.ts"],
				rules: { "react-doctor/no-create-object-url-without-revoke": "off" },
			},
		],
		env: {
			browser: true,
			builtin: true,
		},
		ignorePatterns: ["dist/**"],
		options: {
			typeAware: true,
			typeCheck: true,
		},
	},
});
