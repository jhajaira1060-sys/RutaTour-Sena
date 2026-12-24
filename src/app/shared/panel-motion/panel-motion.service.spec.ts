import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PanelMotionService } from './panel-motion.service';

@Component({ template: '' })
class Host {
  readonly motion = inject(PanelMotionService);
}

describe('preferencia de animaciones del panel', () => {
  afterEach(() => localStorage.removeItem('rutatour.panel.animations'));

  it('recupera la preferencia guardada y comparte el cambio entre vistas', () => {
    localStorage.setItem('rutatour.panel.animations', 'off');
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const motion = fixture.componentInstance.motion;
    expect(motion.enabled()).toBe(false);
    motion.toggle();
    expect(TestBed.inject(PanelMotionService).enabled()).toBe(true);
    expect(localStorage.getItem('rutatour.panel.animations')).toBe('on');
    fixture.destroy();
  });

  it('activa las animaciones por defecto', () => {
    localStorage.removeItem('rutatour.panel.animations');
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    expect(fixture.componentInstance.motion.enabled()).toBe(true);
    fixture.destroy();
  });
});
