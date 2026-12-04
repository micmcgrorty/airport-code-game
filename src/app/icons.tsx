// Line icons, drawn in the text colour around them. They're decoration: whatever they sit beside
// says what it does.

type IconProps = { size?: number };

function Icon({ size = 22, children }: IconProps & { children: React.ReactNode }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2.2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{children}
		</svg>
	);
}

export function PlaneIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
		</Icon>
	);
}

export function BackIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="m15 18-6-6 6-6" />
		</Icon>
	);
}

export function SearchIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<circle cx="11" cy="11" r="7" />
			<path d="m20 20-3.5-3.5" />
		</Icon>
	);
}

export function CheckIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M20 6 9 17l-5-5" />
		</Icon>
	);
}

export function ArrowIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M5 12h14M13 6l6 6-6 6" />
		</Icon>
	);
}

export function ExternalIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M7 17 17 7M8 7h9v9" />
		</Icon>
	);
}

export function CameraIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
			<circle cx="12" cy="13" r="3.5" />
		</Icon>
	);
}
