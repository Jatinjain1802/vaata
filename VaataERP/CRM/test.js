const getZoneFromOrder = (order) => {
    let rawAddress = order.shipping_address || order.area || '';
    if (!rawAddress) return 'Unknown Zone';

    rawAddress = rawAddress.replace(/\b\d{6}\b/g, '').trim();

    if (rawAddress.length < 20 && !rawAddress.includes(',')) {
      return rawAddress;
    }

    const parts = rawAddress.split(',').map(p => p.trim()).filter(Boolean);
    if (parts.length <= 1) return rawAddress;

    const stateKeywords = [
      'pradesh', 'nadu', 'bengal', 'kerala', 'karnataka', 'maharashtra', 'gujarat', 
      'rajasthan', 'punjab', 'haryana', 'bihar', 'jharkhand', 'odisha', 'chhattisgarh', 
      'telangana', 'assam', 'goa', 'india', 'mp', 'up', 'ap', 'hp', 'cg', 'rj', 'gj', 'mh', 'delhi'
    ];

    const lastPart = parts[parts.length - 1].toLowerCase();
    const isStateOrCountry = stateKeywords.some(state => lastPart.includes(state)) || lastPart === 'uk';

    let cityIndex = parts.length - 1; 
    
    if (isStateOrCountry && parts.length >= 3) {
      cityIndex = parts.length - 2;
    } else if (isStateOrCountry && parts.length === 2) {
      cityIndex = 0;
    }

    let locality = '';
    let city = '';

    if (cityIndex > 0) {
      locality = parts[cityIndex - 1];
      city = parts[cityIndex];
    } else {
      locality = parts[0];
      city = parts.length > 1 ? parts[1] : parts[0];
    }

    if (locality.includes(':')) {
      locality = locality.split(':').pop().trim();
    }

    const addressPrefixRegex = /^(?:EWS|LIG|MIG|H\\.?No|Plot|Shop|House NO|Flat|Block|Sector|Phase|Ward)\s*(?:No)?\s*\.?\s*\d+[\/\-A-Za-z0-9]*\s+(.*)/i;
    const match = locality.match(addressPrefixRegex);
    if (match && match[1]) {
      locality = match[1].trim();
    } else {
      const numberPrefixRegex = /^\d+[A-Za-z]?[\/\-]?\d*\s+(.*)/;
      const matchNum = locality.match(numberPrefixRegex);
      if (matchNum && matchNum[1]) {
         locality = matchNum[1].trim();
      }
    }

    locality = locality.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());
    city = city.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());

    return \\, \\;
  };

console.log(getZoneFromOrder({shipping_address: 'Garib kirana: Navkar Complex, 201, Teen Batti Chauraha, Madhav Nagar, Ujjain, Madhya Pradesh'}));
