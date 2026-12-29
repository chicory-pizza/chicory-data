import {createRootRoute, Outlet} from '@tanstack/react-router';
import {TanStackRouterDevtools} from '@tanstack/react-router-devtools';

import {tanstackDevtools} from '../util/trustedTypes';

function RootComponent() {
	return (
		<>
			<Outlet />

			{!import.meta.env.PROD ? (
				<TanStackRouterDevtools trustedTypesPolicy={tanstackDevtools} />
			) : null}
		</>
	);
}

export const Route = createRootRoute({
	component: RootComponent,
});
