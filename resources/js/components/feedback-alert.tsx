import { Alert } from '@chakra-ui/react';
import type { Feedback } from '@/lib/passkeys';

export function FeedbackAlert({ feedback }: { feedback: Feedback }) {
    return (
        <Alert.Root status={feedback.status} borderRadius="md">
            <Alert.Indicator />
            <Alert.Content>
                <Alert.Title>{feedback.title}</Alert.Title>
                {feedback.description && <Alert.Description>{feedback.description}</Alert.Description>}
            </Alert.Content>
        </Alert.Root>
    );
}
