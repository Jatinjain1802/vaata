// JATIN CODE
const axios = require("axios");

const META_GRAPH_API = "https://graph.facebook.com/v22.0";

function getHeaders() {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

exports.sendWhatsAppText = async ({ to, body }) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");
  const url = `${META_GRAPH_API}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body },
  };
  await axios.post(url, payload, { headers: getHeaders() });
};

exports.sendWhatsAppButtons = async ({ to, body, buttons }) => {
  // buttons: [{ id: 'NEW_ORDER', title: 'New Order' }, { id: 'PREV_ORDERS', title: 'Previous Orders' }]
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");

  // Validate inputs
  if (!to || !body || !buttons || !Array.isArray(buttons)) {
    throw new Error("Invalid parameters for sendWhatsAppButtons");
  }

  // Validate button count (WhatsApp limit is 3 buttons)
  if (buttons.length > 3) {
    throw new Error("WhatsApp allows maximum 3 buttons");
  }

  // Validate button titles (WhatsApp limit is 20 characters)
  for (const button of buttons) {
    if (!button.id || !button.title) {
      throw new Error("Button must have id and title");
    }
    if (button.title.length > 20) {
      throw new Error(
        `Button title too long: ${button.title} (max 20 characters)`
      );
    }
    if (button.id.length > 256) {
      throw new Error(`Button id too long: ${button.id} (max 256 characters)`);
    }
  }

  const url = `${META_GRAPH_API}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: body },
      action: {
        buttons: buttons.map((b) => ({
          type: "reply",
          reply: { id: b.id, title: b.title },
        })),
      },
    },
  };

  console.log(
    "Sending WhatsApp buttons payload:",
    JSON.stringify(payload, null, 2)
  );

  try {
    const response = await axios.post(url, payload, { headers: getHeaders() });
    console.log("WhatsApp buttons sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error(
      "Error sending WhatsApp buttons:",
      error.response?.data || error.message
    );
    throw error;
  }
};

exports.sendWhatsAppList = async ({ to, body, buttonText, sections }) => {
  // sections: [{ title: "Section Title", rows: [{ id: "ORDER_1", title: "Order #1", description: "₹100 - PENDING" }] }]
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");

  // Validate inputs
  if (!to || !body || !buttonText || !sections || !Array.isArray(sections)) {
    throw new Error("Invalid parameters for sendWhatsAppList");
  }

  // Validate sections (WhatsApp limit is 10 sections)
  if (sections.length > 10) {
    throw new Error("WhatsApp allows maximum 10 sections");
  }

  // Validate button text (WhatsApp limit is 20 characters)
  if (buttonText.length > 20) {
    throw new Error(`Button text too long: ${buttonText} (max 20 characters)`);
  }

  // Validate rows in each section
  for (const section of sections) {
    if (!section.title || !section.rows || !Array.isArray(section.rows)) {
      throw new Error("Section must have title and rows array");
    }

    // WhatsApp limit is 10 rows per section
    if (section.rows.length > 10) {
      throw new Error(`Section "${section.title}" has too many rows (max 10)`);
    }

    // Validate each row
    for (const row of section.rows) {
      if (!row.id || !row.title) {
        throw new Error("Row must have id and title");
      }
      if (row.title.length > 24) {
        throw new Error(`Row title too long: ${row.title} (max 24 characters)`);
      }
      if (row.description && row.description.length > 72) {
        throw new Error(
          `Row description too long: ${row.description} (max 72 characters)`
        );
      }
      if (row.id.length > 200) {
        throw new Error(`Row id too long: ${row.id} (max 200 characters)`);
      }
    }
  }

  const url = `${META_GRAPH_API}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "list",
      body: { text: body },
      action: {
        button: buttonText,
        sections: sections.map((section) => ({
          title: section.title,
          rows: section.rows.map((row) => ({
            id: row.id,
            title: row.title,
            description: row.description || "",
          })),
        })),
      },
    },
  };

  console.log(
    "Sending WhatsApp list payload:",
    JSON.stringify(payload, null, 2)
  );

  try {
    const response = await axios.post(url, payload, { headers: getHeaders() });
    console.log("WhatsApp list sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error(
      "Error sending WhatsApp list:",
      error.response?.data || error.message
    );
    throw error;
  }
};

exports.sendWhatsAppCatalogMessage = async ({ to }) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const catalogId = process.env.WHATSAPP_CATALOG_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");
  if (!catalogId) throw new Error("Missing WHATSAPP_CATALOG_ID");
  const url = `${META_GRAPH_API}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "catalog_message",
      body: { text: "🛍️ Browse our catalog below 👇" },
      action: {
        name: "catalog_message",
        catalog_id: catalogId,
      },
    },
  };
  await axios.post(url, payload, { headers: getHeaders() });
};
exports.sendWhatsAppCTAUrl = async ({ to, body, header, footer, buttonText, url }) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");

  if (!to || !body || !buttonText || !url) {
    throw new Error("Invalid parameters for sendWhatsAppCTAUrl");
  }

  const data = {
    messaging_product: "whatsapp",
    to: to,
    type: "interactive",
    interactive: {
      type: "cta_url",
      body: {
        text: body
      },
      action: {
        name: "cta_url",
        parameters: {
          display_text: buttonText,
          url: url
        }
      }
    }
  };

  if (header) {
    data.interactive.header = {
      type: "text",
      text: header
    };
  }

  if (footer) {
    data.interactive.footer = {
      text: footer
    };
  }

  console.log("Sending WhatsApp CTA URL payload:", JSON.stringify(data, null, 2));

  try {
    const response = await axios.post(
      `${META_GRAPH_API}/${phoneNumberId}/messages`,
      data,
      { headers: getHeaders() }
    );
    console.log("WhatsApp CTA URL sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error(
      "Error sending WhatsApp CTA URL:",
      error.response?.data || error.message
    );
    throw error;
  }
};
// Upload media to WhatsApp
exports.uploadWhatsAppMedia = async (filePath) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");

  const url = `${META_GRAPH_API}/${phoneNumberId}/media`;
  const form = new (require("form-data"))();
  form.append("messaging_product", "whatsapp");
  form.append("file", require("fs").createReadStream(filePath));

  try {
    console.log(`Uploading media to WhatsApp: ${filePath}`);
    const response = await axios.post(url, form, {
      headers: {
        ...getHeaders(),
        ...form.getHeaders(),
      },
    });
    console.log("Media upload success:", response.data);
    return response.data.id; // Return media ID
  } catch (error) {
    console.error("Error uploading media:", error.response?.data || error.message);
    throw error;
  }
};

// Send document message
exports.sendWhatsAppDocument = async ({ to, mediaId, filename, caption }) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");

  const url = `${META_GRAPH_API}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "document",
    document: {
      id: mediaId,
      filename: filename || "document.pdf",
      caption: caption || "",
    },
  };

  try {
    const response = await axios.post(url, payload, { headers: getHeaders() });
    console.log("Document sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error("Error sending document:", error.response?.data || error.message);
    throw error;
  }
};
// Send Template Message
exports.sendWhatsAppTemplate = async ({ to, templateName, components }) => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneNumberId) throw new Error("Missing WHATSAPP_PHONE_NUMBER_ID");

  const url = `${META_GRAPH_API}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: {
        code: "en_US", // or your preferred default
      },
      components: components || [],
    },
  };

  try {
    const response = await axios.post(url, payload, { headers: getHeaders() });
    console.log(`Template ${templateName} sent successfully to ${to}`);
    return response.data;
  } catch (error) {
    console.error(
      `Error sending WhatsApp template (${templateName}):`,
      error.response?.data || error.message
    );
    throw error;
  }
};
// JATIN CODE ABOVE THIS LINE
