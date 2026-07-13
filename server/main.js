import { Meteor } from 'meteor/meteor';

// Issue 2: uncomment the next line to reproduce the native-addon bundling
// failure. @vlasky/shacrypt is a small node-gyp package whose entry does
// require('./build/Release/shacrypt') - the extension-less convention used
// by virtually every native addon. The server Rspack build then fails with
// "Module not found: Can't resolve './build/Release/shacrypt'" (and adding
// resolve.extensions just leads to a parse error on the .node binary).
// import '@vlasky/shacrypt';

Meteor.startup(() => {
  // code to run on server at startup
});
