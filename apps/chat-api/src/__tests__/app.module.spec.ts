import { AppModule } from '../app.module';

describe('AppModule', () => {
  describe('Module Structure', () => {
    it('should be defined', () => {
      expect(AppModule).toBeDefined();
    });

    it('should have imports', () => {
      // Test that the module has expected imports
      const moduleMetadata = Reflect.getMetadata('imports', AppModule);
      expect(moduleMetadata).toBeDefined();
      expect(Array.isArray(moduleMetadata)).toBe(true);
    });

    it('should have providers', () => {
      // Test that the module has expected providers
      const moduleProviders = Reflect.getMetadata('providers', AppModule);
      expect(moduleProviders).toBeDefined();
      expect(Array.isArray(moduleProviders)).toBe(true);
    });
  });

  // describe('ChatModule', () => {
  //   it('should be defined', () => {
  //     expect(ChatModule).toBeDefined();
  //   });

  //   it('should have providers', () => {
  //     const moduleProviders = Reflect.getMetadata('providers', ChatModule);
  //     expect(moduleProviders).toBeDefined();
  //     expect(Array.isArray(moduleProviders)).toBe(true);
  //     expect(moduleProviders.length).toBeGreaterThan(0);
  //   });
  // });
});
