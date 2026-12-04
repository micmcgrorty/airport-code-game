import { Component, type ReactNode } from "react";

import buttons from "./buttons.module.css";
import styles from "./load-boundary.module.css";

// Shows a message and a Try again button when something its children load (with use()) fails,
// for example the airport list on a phone that's offline. alongside is shown with the message, for
// what still works without what failed.
export class LoadBoundary extends Component<
	{ children: ReactNode; message: string; onRetry?: () => void; alongside?: ReactNode },
	{ failed: boolean }
> {
	override state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	override render() {
		if (!this.state.failed) return this.props.children;
		return (
			<div className={styles.failure}>
				{this.props.alongside}
				<p role="alert">{this.props.message}</p>
				<button
					type="button"
					className={buttons.primary}
					onClick={() => {
						this.props.onRetry?.();
						this.setState({ failed: false });
					}}
				>
					Try again
				</button>
			</div>
		);
	}
}
