<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Laravel\Passkeys\Actions\DeletePasskey;
use Laravel\Passkeys\Actions\GenerateVerificationOptions;
use Laravel\Passkeys\Actions\VerifyPasskey;
use Laravel\Passkeys\Http\Requests\PasskeyVerificationRequest;
use Laravel\Passkeys\Passkeys;
use Laravel\Passkeys\Support\WebAuthn;

/**
 * "Remove passkey" from the login screen (user is signed out).
 *
 * The user has to prove they hold the passkey (a normal WebAuthn assertion)
 * before we delete it. If it was their last passkey the account is deleted
 * too, because without a passkey nobody could ever sign in to it again.
 */
class PasskeyRemovalController extends Controller
{
    public function options(Request $request, GenerateVerificationOptions $generate): JsonResponse
    {
        $options = $generate();

        $request->session()->put('passkey.verification_options', WebAuthn::toJson($options));

        return response()->json([
            'options' => WebAuthn::toBrowserArray($options),
        ]);
    }

    public function destroy(
        PasskeyVerificationRequest $request,
        VerifyPasskey $verify,
        DeletePasskey $deletePasskey,
    ): JsonResponse {
        $passkey = $verify($request->credential(), $request->verificationOptions());

        $user = $passkey->user;

        $accountDeleted = DB::transaction(function () use ($user, $passkey, $deletePasskey): bool {
            $deletePasskey($user, $passkey);

            if ($user->passkeys()->exists()) {
                return false;
            }

            $user->delete();

            return true;
        });

        return response()->json([
            'status' => 'passkey-removed',
            'accountDeleted' => $accountDeleted,
            // Lets the browser tell the user's password manager to forget this
            // passkey too (WebAuthn Signal API, where supported).
            'rpId' => Passkeys::relyingPartyId(),
            'credentialId' => $passkey->credential_id,
        ]);
    }
}
