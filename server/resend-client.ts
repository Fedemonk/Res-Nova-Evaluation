import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return {apiKey: connectionSettings.settings.api_key, fromEmail: connectionSettings.settings.from_email};
}

export async function getUncachableResendClient() {
  const credentials = await getCredentials();
  return {
    client: new Resend(credentials.apiKey),
    fromEmail: connectionSettings.settings.from_email
  };
}

export async function sendPeriziaCompletataEmail(
  recipientEmail: string, 
  contratto: string, 
  societa: string
) {
  try {
    const { client, fromEmail } = await getUncachableResendClient();
    
    await client.emails.send({
      from: fromEmail,
      to: recipientEmail,
      subject: `Perizia completata - Contratto ${contratto}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a2b4a;">Perizia Completata</h2>
          <p>La perizia per il contratto <strong>${contratto}</strong> della società <strong>${societa}</strong> è stata completata.</p>
          <p>È ora possibile scaricare il PDF completo accedendo alla piattaforma RESNOVA.</p>
          <br/>
          <p style="color: #666; font-size: 14px;">Questo è un messaggio automatico, si prega di non rispondere.</p>
        </div>
      `,
    });
    
    return { success: true };
  } catch (error) {
    console.error('Errore invio email:', error);
    return { success: false, error };
  }
}

export async function sendNuovaRichiestaEmail(
  peritoEmail: string,
  contratto: string,
  societa: string,
  richiedente: string,
  note?: string
) {
  try {
    const { client, fromEmail } = await getUncachableResendClient();
    
    await client.emails.send({
      from: fromEmail,
      to: peritoEmail,
      subject: `Nuova richiesta perizia - Contratto ${contratto}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a2b4a;">Nuova Richiesta Perizia</h2>
          <p>È stata caricata una nuova richiesta di perizia:</p>
          <ul style="line-height: 1.8;">
            <li><strong>Contratto:</strong> ${contratto}</li>
            <li><strong>Società:</strong> ${societa}</li>
            <li><strong>Richiedente:</strong> ${richiedente}</li>
          </ul>
          ${note ? `<p><strong>Note:</strong><br/>${note}</p>` : ''}
          <p>Accedi alla piattaforma RESNOVA per gestire la richiesta.</p>
          <br/>
          <p style="color: #666; font-size: 14px;">Questo è un messaggio automatico, si prega di non rispondere.</p>
        </div>
      `,
    });
    
    return { success: true };
  } catch (error) {
    console.error('Errore invio email notifica perito:', error);
    return { success: false, error };
  }
}

export async function sendChatNotificationEmail(
  recipientEmail: string,
  senderName: string,
  contratto: string,
  messagePreview: string
) {
  try {
    const { client, fromEmail } = await getUncachableResendClient();
    
    await client.emails.send({
      from: fromEmail,
      to: recipientEmail,
      subject: `Nuovo messaggio - Perizia ${contratto}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a2b4a;">Nuovo Messaggio</h2>
          <p><strong>${senderName}</strong> ha inviato un nuovo messaggio riguardo alla perizia <strong>${contratto}</strong>:</p>
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #333;">${messagePreview.substring(0, 200)}${messagePreview.length > 200 ? '...' : ''}</p>
          </div>
          <p>Accedi alla piattaforma RESNOVA per rispondere al messaggio.</p>
          <br/>
          <p style="color: #666; font-size: 14px;">Questo è un messaggio automatico, si prega di non rispondere.</p>
        </div>
      `,
    });
    
    return { success: true };
  } catch (error) {
    console.error('Errore invio email notifica chat:', error);
    return { success: false, error };
  }
}
