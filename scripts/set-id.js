// npm run set-id com.yourname.wickwater
const fs = require('fs'), id = process.argv[2];
if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(id || '')) { console.error('Usage: npm run set-id com.yourname.wickwater'); process.exit(1); }
const edit = (f, re, to) => fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(re, to));
edit('capacitor.config.json', /"appId": "[^"]*"/, `"appId": "${id}"`);
edit('ios/App/App.xcodeproj/project.pbxproj', /PRODUCT_BUNDLE_IDENTIFIER = [^;]*;/g, `PRODUCT_BUNDLE_IDENTIFIER = "${id}";`);
console.log('Bundle ID is now', id);
