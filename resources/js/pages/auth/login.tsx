import {
    Box,
    Button,
    Card,
    Center,
    Circle,
    CloseButton,
    Dialog,
    Field,
    HStack,
    Icon,
    Input,
    List,
    Portal,
    Separator,
    Stack,
    Text,
} from '@chakra-ui/react';
import { Head, router, usePage } from '@inertiajs/react';
import { Passkeys } from '@laravel/passkeys';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import { ArrowLeft, Fingerprint, KeyRound, Trash2, UserPlus } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { FeedbackAlert } from '@/components/feedback-alert';
import { toaster } from '@/components/toaster';
import { postJson, ValidationError } from '@/lib/http';
import { deviceLabel, describePasskeyError, type Feedback, forgetPasskeyOnDevice } from '@/lib/passkeys';

type Mode = 'signin' | 'signup';

export default function Login() {
    const { flash } = usePage().props;
    const [mode, setMode] = useState<Mode>('signin');

    useEffect(() => {
        if (flash.status === 'signed-out') {
            toaster.create({ type: 'info', title: 'You have been signed out.', closable: true });
        }
    }, [flash.status]);

    return (
        <>
            <Head title={mode === 'signin' ? 'Sign in' : 'Create a passkey'} />

            <Center minH="100dvh" p="4">
                <Card.Root w="full" maxW="md" shadow="lg">
                    <Card.Header alignItems="center" textAlign="center" gap="3">
                        <Circle size="14" bg="teal.subtle" color="teal.fg">
                            <Icon boxSize="7">
                                <KeyRound />
                            </Icon>
                        </Circle>
                        <Card.Title textStyle="2xl">{mode === 'signin' ? 'Welcome' : 'Create your passkey'}</Card.Title>
                        <Card.Description>
                            {mode === 'signin'
                                ? 'Sign in with your passkey. No password needed.'
                                : 'Your device will save a passkey (Touch ID, Face ID, Windows Hello, phone or security key).'}
                        </Card.Description>
                    </Card.Header>

                    <Card.Body>
                        <BrowserSupportNotice />
                        {mode === 'signin' ? (
                            <SignInPanel onCreatePasskey={() => setMode('signup')} />
                        ) : (
                            <SignUpPanel onBack={() => setMode('signin')} />
                        )}
                    </Card.Body>

                    <Card.Footer justifyContent="center" borderTopWidth="1px" pt="4">
                        <RemovePasskeyDialog />
                    </Card.Footer>
                </Card.Root>
            </Center>
        </>
    );
}

function BrowserSupportNotice() {
    const [supported, setSupported] = useState(true);

    useEffect(() => setSupported(Passkeys.isSupported()), []);

    if (supported) {
        return null;
    }

    return (
        <Box mb="4">
            <FeedbackAlert
                feedback={{
                    status: 'warning',
                    title: "This browser doesn't support passkeys.",
                    description: 'Open the app at http://localhost:8000 in a recent Chrome, Safari, Edge or Firefox.',
                }}
            />
        </Box>
    );
}

/** Existing users: discoverable-credential sign-in (no email needed). */
function SignInPanel({ onCreatePasskey }: { onCreatePasskey: () => void }) {
    const { verify, isLoading, errorInstance, isSupported } = usePasskeyVerify({
        onSuccess: (response) => router.visit(response?.redirect ?? '/'),
    });

    return (
        <Stack gap="4">
            <Button size="lg" colorPalette="teal" onClick={verify} loading={isLoading} loadingText="Waiting for your passkey…" disabled={!isSupported}>
                <Fingerprint /> Sign in with passkey
            </Button>

            {errorInstance && <FeedbackAlert feedback={describePasskeyError(errorInstance, 'signin')} />}

            <HStack>
                <Separator flex="1" />
                <Text flexShrink="0" textStyle="sm" color="fg.muted">
                    First time here?
                </Text>
                <Separator flex="1" />
            </HStack>

            <Button size="lg" variant="outline" onClick={onCreatePasskey} disabled={isLoading}>
                <UserPlus /> Create a passkey
            </Button>
        </Stack>
    );
}

/** First visit: create the account, then its passkey, then land on the home page. */
function SignUpPanel({ onBack }: { onBack: () => void }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setErrors({});
        setFeedback(null);
        setBusy(true);

        try {
            await postJson('/signup', { name, email });

            const response = (await Passkeys.register({
                name: deviceLabel(),
                routes: { options: '/signup/passkey/options', submit: '/signup/passkey' },
            })) as unknown as { redirect?: string };

            router.visit(response.redirect ?? '/');
        } catch (error) {
            if (error instanceof ValidationError) {
                setErrors(error.errors);
            } else {
                setFeedback(describePasskeyError(error, 'signup'));
            }

            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} noValidate>
            <Stack gap="4">
                <Field.Root invalid={!!errors.name} required>
                    <Field.Label>
                        Name <Field.RequiredIndicator />
                    </Field.Label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Jane Doe" autoFocus />
                    <Field.ErrorText>{errors.name}</Field.ErrorText>
                </Field.Root>

                <Field.Root invalid={!!errors.email} required>
                    <Field.Label>
                        Email <Field.RequiredIndicator />
                    </Field.Label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="jane@example.com" />
                    <Field.ErrorText>{errors.email}</Field.ErrorText>
                </Field.Root>

                {(feedback || errors.credential) && (
                    <FeedbackAlert feedback={feedback ?? { status: 'error', title: errors.credential }} />
                )}

                <Button type="submit" size="lg" colorPalette="teal" loading={busy} loadingText="Creating passkey…">
                    <KeyRound /> Create passkey & continue
                </Button>

                <Button variant="ghost" onClick={onBack} disabled={busy}>
                    <ArrowLeft /> I already have a passkey
                </Button>
            </Stack>
        </form>
    );
}

type RemovalResponse = {
    accountDeleted: boolean;
    rpId: string;
    credentialId: string;
};

/** Remove a passkey from the login screen; the user proves they hold it first. */
function RemovePasskeyDialog() {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<Feedback | null>(null);

    async function remove() {
        setBusy(true);
        setFeedback(null);

        try {
            const response = (await Passkeys.verify({
                routes: { options: '/passkeys/remove/options', submit: '/passkeys/remove' },
            })) as unknown as RemovalResponse;

            const forgotten = await forgetPasskeyOnDevice(response.rpId, response.credentialId);

            setOpen(false);
            toaster.create({
                type: 'success',
                title: response.accountDeleted ? 'Passkey and account removed' : 'Passkey removed',
                description: forgotten
                    ? 'Your browser was also asked to delete it from your password manager.'
                    : 'You can also delete it from your password manager (e.g. iCloud Keychain, Google Password Manager).',
                closable: true,
                duration: 8000,
            });
        } catch (error) {
            setFeedback(describePasskeyError(error, 'remove'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Dialog.Root
            role="alertdialog"
            open={open}
            onOpenChange={(details) => {
                setOpen(details.open);
                setFeedback(null);
            }}
        >
            <Dialog.Trigger asChild>
                <Button variant="ghost" size="sm" colorPalette="red">
                    <Trash2 /> Remove a passkey
                </Button>
            </Dialog.Trigger>

            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content>
                        <Dialog.Header>
                            <Dialog.Title>Remove your passkey?</Dialog.Title>
                        </Dialog.Header>

                        <Dialog.Body>
                            <Stack gap="3">
                                <Text>Your browser will ask you to confirm with the passkey you want to remove.</Text>
                                <List.Root ps="5" gap="1" color="fg.muted" textStyle="sm">
                                    <List.Item>The passkey stops working for this app right away.</List.Item>
                                    <List.Item>
                                        If it's your only passkey, your account is deleted too, because nothing could sign in to it anymore. You can create a new
                                        one any time.
                                    </List.Item>
                                </List.Root>
                                {feedback && <FeedbackAlert feedback={feedback} />}
                            </Stack>
                        </Dialog.Body>

                        <Dialog.Footer>
                            <Dialog.ActionTrigger asChild>
                                <Button variant="outline" disabled={busy}>
                                    Cancel
                                </Button>
                            </Dialog.ActionTrigger>
                            <Button colorPalette="red" onClick={remove} loading={busy} loadingText="Waiting for your passkey…">
                                <Fingerprint /> Verify & remove
                            </Button>
                        </Dialog.Footer>

                        <Dialog.CloseTrigger asChild>
                            <CloseButton size="sm" />
                        </Dialog.CloseTrigger>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    );
}
