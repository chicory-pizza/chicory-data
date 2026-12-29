import {useMemo} from 'react';

import checkCanvasTampering from '../util/checkCanvasTampering';

import MessageBox from './MessageBox';

type Props = Readonly<{
	startCheck: boolean;
}>;

export default function CanvasTamperedAlert({startCheck}: Props) {
	const isCanvasTampered = useMemo(() => {
		return startCheck ? checkCanvasTampering() : false;
	}, [startCheck]);

	if (!isCanvasTampered) {
		return null;
	}

	return (
		<MessageBox
			title="Cannot get accurate colors due to browser privacy settings"
			message={
				<>
					<p>
						This can be caused by browser/privacy extensions or settings that
						resist canvas fingerprinting,
						<br />
						please add this website as an allowed exception.
					</p>

					{navigator.userAgent.includes('Safari/') &&
					!navigator.userAgent.includes('Chrome/') ? (
						<p>
							You might need to ‘Reload Reducing Privacy Protections’ in Safari.
						</p>
					) : null}

					{navigator.userAgent.includes('Firefox/') ? (
						<p>
							You might need to allow HTML5 canvas image data for this website
							in Firefox.
						</p>
					) : null}
				</>
			}
			type="ERROR"
		/>
	);
}
