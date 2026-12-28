import {Button, Group, Modal, Stack, Textarea} from '@mantine/core';
import {useState} from 'react';

import ErrorBoundary from '../../common/ErrorBoundary';
import MessageBox from '../../common/MessageBox';
import {useCurrentCoordinatesNonNullable} from '../CurrentCoordinatesContext';
import type {LevelType} from '../types/LevelType';
import getLevelLabel from '../util/getLevelLabel';
import {useWorldDataNonNullable} from '../WorldDataContext';

import styles from './EditRawLevelDataModal.module.css';

type Props = Readonly<{
	isOpen: boolean;
	level: LevelType;
	onModalRequestClose: () => void;
}>;

export default function EditRawLevelDataModal(props: Props) {
	const {dispatch} = useWorldDataNonNullable();
	const [currentCoordinates] = useCurrentCoordinatesNonNullable();
	const [prevLevel, setPrevLevel] = useState(props.level);

	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	function getLatestDataText() {
		return JSON.stringify(props.level, null, 2);
	}

	const [draftText, setDraftText] = useState(() => getLatestDataText());

	if (props.isOpen && props.level !== prevLevel) {
		setDraftText(getLatestDataText());
		setPrevLevel(props.level);
	}

	function onFormSubmit(ev: React.SyntheticEvent<HTMLFormElement>) {
		ev.preventDefault();

		setErrorMessage(null);

		let level;
		try {
			// todo validate using Zod
			level = JSON.parse(draftText) as LevelType;
		} catch (error) {
			console.error(error);
			setErrorMessage('The level_data JSON is invalid.');
			return;
		}

		dispatch({
			type: 'setRawLevel',
			coordinates: currentCoordinates,
			level,
		});

		setPrevLevel(level);

		props.onModalRequestClose();
	}

	return (
		<Modal
			onClose={props.onModalRequestClose}
			opened={props.isOpen}
			size="auto"
			title={
				'Edit raw data for level ' +
				getLevelLabel(currentCoordinates, props.level)
			}
		>
			<ErrorBoundary>
				<form action="#" onSubmit={onFormSubmit}>
					<Stack>
						<Textarea
							classNames={{input: styles.textarea}}
							data-autofocus
							data-testid="editrawleveldatamodal-textarea"
							onChange={(ev) => {
								setDraftText(ev.currentTarget.value);
							}}
							required
							resize="both"
							spellCheck={false}
							value={draftText}
						/>

						<Group justify="flex-end">
							<Button data-testid="editrawleveldatamodal-submit" type="submit">
								Save
							</Button>
						</Group>

						{errorMessage != null ? (
							<MessageBox message={errorMessage} type="ERROR" />
						) : null}
					</Stack>
				</form>
			</ErrorBoundary>
		</Modal>
	);
}
